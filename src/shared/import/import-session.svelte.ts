import { get } from 'svelte/store';
import { toUserMessage, importOrReload } from '@shared/utils';
import { importStore, authStore } from '@core/stores';
import { ImportService, EventsService } from '@core/services';
import type { ParsedEvent, Location, EventType, Team } from '@types';
import { applyTrainingTitles, assignDefaultEventTypes, eventTypesForTeam } from './event-types';
import {
  assignLocationId,
  buildMapsUrl,
  findUnknownLocations,
  isEventComplete,
  isMatchPending,
  type LocationResolution,
  type NewLocationField,
  type ResolutionAction,
} from './locations';

interface SessionProps {
  fixedTeamId: string | null;
  teams: Team[];
}

/** State and actions of one event import: parse a file, edit the events, confirm and import them. */
export class ImportSession {
  selectedFile = $state<File | null>(null);
  parsedEvents = $state<ParsedEvent[]>([]);
  error = $state('');
  success = $state('');
  parsing = $state(false);
  importing = $state(false);
  step = $state<'edit' | 'confirm'>('edit');
  currentEventIndex = $state(0);
  allLocations = $state<Location[]>([]);
  allEventTypes = $state<EventType[]>([]);
  unknownLocations = $state<ReadonlySet<string>>(new Set());
  locationResolutions = $state<Record<string, LocationResolution>>({});
  selectedTeamId = $state('');

  // A getter, so derived values follow the component's props.
  #props: () => SessionProps;
  #isActive: () => boolean;

  teamId = $derived.by(() => this.#props().fixedTeamId || this.selectedTeamId);

  teamName = $derived.by(() => {
    if (!this.teamId) return 'Public (no team)';
    return this.#props().teams.find((t) => t.id === this.teamId)?.name ?? 'Team';
  });

  availableEventTypes = $derived.by(() => eventTypesForTeam(this.allEventTypes, this.teamId));

  currentEvent = $derived.by(() => this.parsedEvents[this.currentEventIndex] ?? null);

  currentLocationText = $derived.by(() => this.currentEvent?.location?.trim() ?? '');

  currentLocationIsUnknown = $derived.by(
    () => this.currentLocationText !== '' && this.unknownLocations.has(this.currentLocationText),
  );

  completedCount = $derived.by(() => this.parsedEvents.filter((_, i) => this.isComplete(i)).length);

  hasUnconfirmedMaps = $derived.by(() =>
    [...this.unknownLocations].some((text) => {
      const resolution = this.locationResolutions[text];
      return resolution?.action === 'create' && !resolution.mapsConfirmed;
    }),
  );

  canProceedToConfirm = $derived.by(
    () =>
      this.parsedEvents.length > 0 &&
      ![...this.unknownLocations].some((text) => isMatchPending(this.locationResolutions[text])) &&
      !this.importing &&
      !this.parsing &&
      this.parsedEvents.every((e) => e.event_type_id),
  );

  canImport = $derived.by(() => this.step === 'confirm' && !this.hasUnconfirmedMaps && !this.importing);

  /** `isActive` is false once the upload is no longer shown, so a failing parser chunk reloads nothing. */
  constructor(props: () => SessionProps, isActive: () => boolean) {
    this.#props = props;
    this.#isActive = isActive;
    // Seeded once from the prop; the user can pick another team afterwards.
    this.selectedTeamId = props().fixedTeamId ?? '';
  }

  isComplete(index: number): boolean {
    return isEventComplete(this.parsedEvents[index], this.unknownLocations, this.locationResolutions);
  }

  async selectFile(file: File): Promise<void> {
    this.#reset();
    this.selectedFile = file;
    this.error = '';
    this.success = '';

    try {
      this.parsing = true;
      this.allEventTypes = await EventsService.getEventTypes();
      // Loaded on demand so pages without an import never download the parsers.
      const { parseFile } = await importOrReload('parser', () => import('../parsers/file-parser'), this.#isActive);
      this.parsedEvents = await parseFile(file, this.#isActive);
      if (this.parsedEvents.length === 0) {
        this.error = 'No events found in the file.';
        this.selectedFile = null;
        return;
      }
      assignDefaultEventTypes(this.parsedEvents, this.availableEventTypes);
      applyTrainingTitles(this.parsedEvents, this.allEventTypes);
      await this.#detectUnknownLocations();
    } catch (err) {
      this.error = toUserMessage(err, 'Failed to parse file');
      this.selectedFile = null;
    } finally {
      this.parsing = false;
    }
  }

  cancel(): void {
    this.#reset();
    this.error = '';
    this.success = '';
  }

  updateCurrentEvent(field: keyof ParsedEvent, value: string): void {
    if (!this.currentEvent) return;
    this.parsedEvents[this.currentEventIndex] = { ...this.currentEvent, [field]: value };
  }

  goToEvent(index: number): void {
    if (index < 0 || index >= this.parsedEvents.length) return;
    this.currentEventIndex = index;
  }

  nextEvent(): void {
    this.goToEvent(this.currentEventIndex + 1);
  }

  prevEvent(): void {
    this.goToEvent(this.currentEventIndex - 1);
  }

  setResolutionAction(locationText: string, action: ResolutionAction): void {
    const existing = this.locationResolutions[locationText];
    const mapsConfirmed = action === 'create' ? false : (existing?.mapsConfirmed ?? false);
    this.locationResolutions[locationText] = { ...existing, action, mapsConfirmed };
    if (action === 'create') this.generateMapsUrl(locationText);
  }

  setMatchLocation(locationText: string, locationId: string): void {
    this.locationResolutions[locationText] = { ...this.locationResolutions[locationText], action: 'match', locationId };
  }

  setCreateLocationField(locationText: string, field: NewLocationField, value: string): void {
    this.locationResolutions[locationText] = {
      ...this.locationResolutions[locationText],
      action: 'create',
      [field]: value,
      mapsConfirmed: false,
    };
  }

  generateMapsUrl(locationText: string): void {
    const resolution = this.locationResolutions[locationText];
    const mapsUrl = buildMapsUrl(locationText, resolution);
    this.locationResolutions[locationText] = { ...resolution, mapsUrl, mapsConfirmed: false };
  }

  confirmMapsUrl(locationText: string): void {
    if (!this.locationResolutions[locationText]) return;
    this.generateMapsUrl(locationText);
    this.locationResolutions[locationText] = { ...this.locationResolutions[locationText], mapsConfirmed: true };
  }

  proceedToConfirm(): void {
    this.step = 'confirm';
    for (const text of this.unknownLocations) {
      const resolution = this.locationResolutions[text];
      if (resolution?.action === 'create' && !resolution.mapsUrl) this.generateMapsUrl(text);
    }
  }

  backToEdit(): void {
    this.step = 'edit';
  }

  jumpToEvent(index: number): void {
    this.goToEvent(index);
    this.step = 'edit';
  }

  async handleImport(): Promise<void> {
    if (!this.selectedFile || this.parsedEvents.length === 0) return;

    const userId = get(authStore).user?.id || '';

    try {
      this.importing = true;
      importStore.setUploading(true);
      this.error = '';
      this.success = '';

      if (this.unknownLocations.size > 0) await this.#resolveLocations();

      const result = await ImportService.importEvents(
        this.parsedEvents,
        this.selectedFile.name,
        userId,
        this.teamId || undefined,
      );

      this.success = result.success
        ? `Successfully imported ${result.imported} events!`
        : `Imported ${result.imported} events with ${result.errors.length} errors.`;
      if (!result.success && result.errors.length > 0) {
        this.error = result.errors.map((e) => `Row ${e.row}: ${e.error}`).join('\n');
      }

      this.#reset();
    } catch (err) {
      this.error = toUserMessage(err, 'Failed to import events');
    } finally {
      this.importing = false;
      importStore.setUploading(false);
    }
  }

  /** Drops the file and everything derived from it. Messages are left to the caller. */
  #reset(): void {
    this.selectedFile = null;
    this.parsedEvents = [];
    this.unknownLocations = new Set();
    this.locationResolutions = {};
    this.currentEventIndex = 0;
    this.step = 'edit';
  }

  async #detectUnknownLocations(): Promise<void> {
    this.allLocations = await EventsService.getLocations();
    const unknown = findUnknownLocations(this.parsedEvents, this.allLocations);
    for (const text of unknown) this.locationResolutions[text] = { action: 'skip', mapsConfirmed: false };
    this.unknownLocations = new Set(unknown);
  }

  async #resolveLocations(): Promise<void> {
    try {
      for (const [text, resolution] of Object.entries(this.locationResolutions)) {
        if (resolution.action === 'match' && resolution.locationId) {
          assignLocationId(this.parsedEvents, text, resolution.locationId);
        }
        if (resolution.action !== 'create') continue;

        const newLocation = await EventsService.createLocation({
          name: resolution.newName?.trim() || text,
          city: resolution.city?.trim() || undefined,
          address: resolution.address?.trim() || undefined,
          country: resolution.country?.trim() || undefined,
          maps_url: resolution.mapsUrl || undefined,
        });
        assignLocationId(this.parsedEvents, text, newLocation.id);
        this.allLocations = [...this.allLocations, newLocation];
      }
    } catch (err) {
      throw new Error(toUserMessage(err, 'Failed to create location'));
    }
  }
}
