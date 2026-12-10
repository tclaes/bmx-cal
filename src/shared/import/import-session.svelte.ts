import { get } from 'svelte/store';
import { toUserMessage, importOrReload, classifyParsedEvents } from '@shared/utils';
import { importStore, authStore } from '@core/stores';
import { ImportService, EventsService } from '@core/services';
import type { ParsedEvent, Location, EventType, Team } from '@types';
import { applyTrainingTitles, assignDefaultEventTypes, eventTypesForTeam } from './event-types';
import {
  buildMapsUrl,
  findUnknownLocations,
  isEventComplete,
  isMatchPending,
  listedLocation,
  locationsInUse,
  type LocationResolution,
  type NewLocationField,
  type ResolutionAction,
} from './locations';
import { nothingNewMessage, restoreDismissed, resultMessage, splitDuplicates, updateTargets } from './review';
import { resolveLocations } from './resolve-locations';
import type { DismissedEvent, SkippedDuplicate } from './ImportReviewLists.svelte';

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
  info = $state('');
  parsing = $state(false);
  importing = $state(false);
  step = $state<'edit' | 'confirm'>('edit');
  currentEventIndex = $state(0);
  // Parsed events that are certainly in the calendar already, and events the user took out of the review.
  skippedDuplicates = $state<SkippedDuplicate[]>([]);
  dismissedEvents = $state<DismissedEvent[]>([]);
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

  // The key of the current event's choice, or '' when its location needs none.
  currentUnknownLocation = $derived.by(
    () => listedLocation(this.unknownLocations, this.currentEvent?.location) ?? '',
  );

  currentLocationIsUnknown = $derived.by(() => this.currentUnknownLocation !== '');

  completedCount = $derived.by(() => this.parsedEvents.filter((_, i) => this.isComplete(i)).length);

  takenByOthers = $derived.by(() => updateTargets(this.parsedEvents, this.currentEventIndex));

  undecidedMatches = $derived.by(() => this.parsedEvents.filter((e) => e.match && !e.match.decision).length);

  activeUnknownLocations = $derived.by(() => locationsInUse(this.unknownLocations, this.parsedEvents));

  hasUnconfirmedMaps = $derived.by(() =>
    this.activeUnknownLocations.some((text) => {
      const resolution = this.locationResolutions[text];
      return resolution?.action === 'create' && !resolution.mapsConfirmed;
    }),
  );

  canProceedToConfirm = $derived.by(
    () =>
      this.parsedEvents.length > 0 &&
      !this.activeUnknownLocations.some((text) => isMatchPending(this.locationResolutions[text])) &&
      !this.importing &&
      !this.parsing &&
      this.parsedEvents.every((e) => e.event_type_id) &&
      this.undecidedMatches === 0,
  );

  canImport = $derived.by(
    () => this.step === 'confirm' && !this.hasUnconfirmedMaps && !this.importing && this.undecidedMatches === 0,
  );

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
      await this.#matchExistingEvents();
      if (this.parsedEvents.length === 0) {
        this.info = nothingNewMessage(this.skippedDuplicates.length);
        this.selectedFile = null;
        return;
      }
      await this.#detectUnknownLocations();
    } catch (err) {
      this.error = toUserMessage(err, 'Failed to parse file');
      // No half-matched review is left behind: without a file the import could not run anyway.
      this.#reset();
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
    const event = this.currentEvent;
    if (!event) return;
    const updated = { ...event, [field]: value };
    // A link or skip made for the old text, by an import that failed, must not outlive it.
    if (field === 'location' && value.trim().toLowerCase() !== event.location?.trim().toLowerCase()) {
      delete updated.location_id;
      delete updated.location_skipped;
    }
    this.parsedEvents[this.currentEventIndex] = updated;
    if (field === 'location') {
      this.#respellUnknownLocation(value.trim());
      this.#addUnknownLocations([updated]);
    }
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

  chooseUpdate(existingId: string): void {
    const event = this.currentEvent;
    if (!event?.match || this.takenByOthers.has(existingId)) return;
    const match = { ...event.match, decision: 'update' as const, matchId: existingId };
    this.parsedEvents[this.currentEventIndex] = { ...event, match };
  }

  chooseAddAsNew(): void {
    const event = this.currentEvent;
    if (!event?.match) return;
    const match = { ...event.match, decision: 'new' as const, matchId: undefined };
    this.parsedEvents[this.currentEventIndex] = { ...event, match };
  }

  dismissEvent(index: number, reason: DismissedEvent['reason'] = 'dismissed'): void {
    const event = this.parsedEvents[index];
    if (!event) return;
    const rest = this.parsedEvents.filter((_, i) => i !== index);
    if (rest.length === 0) {
      this.#reset();
      this.info = 'No events left to import.';
      return;
    }
    this.dismissedEvents = [...this.dismissedEvents, { event: $state.snapshot(event), reason }];
    this.parsedEvents = rest;
    const current = this.currentEventIndex > index ? this.currentEventIndex - 1 : this.currentEventIndex;
    this.currentEventIndex = Math.min(current, rest.length - 1);
  }

  restoreEvent(dismissedIndex: number): void {
    const item = this.dismissedEvents[dismissedIndex];
    if (!item || this.importing) return;
    const { events, at } = restoreDismissed(this.parsedEvents, item);
    this.parsedEvents = events;
    this.dismissedEvents = this.dismissedEvents.filter((_, i) => i !== dismissedIndex);
    this.currentEventIndex = at;
    this.step = 'edit';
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
      this.info = '';

      await resolveLocations(
        () => this.parsedEvents,
        this.activeUnknownLocations,
        this.locationResolutions,
        (location, text) => {
          this.allLocations = [...this.allLocations, location];
          // A retry after a later failure must not create it again: location names are unique.
          // The user may have changed its capitals while it was being created.
          this.setMatchLocation(listedLocation(this.unknownLocations, text) ?? text, location.id);
        },
      );

      const result = await ImportService.importEvents(
        this.parsedEvents,
        this.selectedFile.name,
        userId,
        this.teamId || undefined,
      );

      const kept = this.dismissedEvents.filter((e) => e.reason === 'kept').length;
      this.success = resultMessage(result, this.skippedDuplicates.length + kept);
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
    this.skippedDuplicates = [];
    this.dismissedEvents = [];
    this.info = '';
    this.unknownLocations = new Set();
    this.locationResolutions = {};
    this.currentEventIndex = 0;
    this.step = 'edit';
  }

  async #matchExistingEvents(): Promise<void> {
    let existing;
    try {
      existing = await ImportService.getExistingEvents(this.teamId || undefined);
    } catch (err) {
      throw new Error(toUserMessage(err, 'Failed to check the existing events'));
    }
    const { review, skipped } = splitDuplicates(this.parsedEvents, classifyParsedEvents(this.parsedEvents, existing));
    this.skippedDuplicates = skipped;
    this.parsedEvents = review;
  }

  async #detectUnknownLocations(): Promise<void> {
    this.allLocations = await EventsService.getLocations();
    this.#addUnknownLocations(this.parsedEvents);
  }

  /** A spelling the user types replaces the listed one, and takes its choice along. */
  #respellUnknownLocation(spelling: string): void {
    const listed = listedLocation(this.unknownLocations, spelling);
    if (!listed || listed === spelling) return;
    this.locationResolutions[spelling] = this.locationResolutions[listed];
    delete this.locationResolutions[listed];
    this.unknownLocations = new Set([...this.unknownLocations].map((text) => (text === listed ? spelling : text)));
  }

  /**
   * Gives each new unknown location text of these events a choice, skipped until the user picks another.
   * Texts are only added, so a choice survives its text being edited away and back.
   */
  #addUnknownLocations(events: ParsedEvent[]): void {
    const listed = new Set([...this.unknownLocations].map((text) => text.toLowerCase()));
    const added = findUnknownLocations(events, this.allLocations).filter((text) => !listed.has(text.toLowerCase()));
    if (added.length === 0) return;
    for (const text of added) this.locationResolutions[text] = { action: 'skip', mapsConfirmed: false };
    this.unknownLocations = new Set([...this.unknownLocations, ...added]);
  }
}
