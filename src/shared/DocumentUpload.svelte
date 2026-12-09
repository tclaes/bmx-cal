<script lang="ts">
  import { untrack } from 'svelte';
  import { FileUpload, Button, Alert, LoadingSpinner, Select, Input } from '@ui';
  import { toUserMessage, importOrReload, classifyParsedEvents } from '@shared/utils';
  import { importStore, authStore } from '@core/stores';
  import { ImportService, EventsService } from '@core/services';
  import DuplicatePanel from './DuplicatePanel.svelte';
  import ImportReviewLists, { type SkippedDuplicate, type DismissedEvent } from './ImportReviewLists.svelte';
  import { getSupportedFileTypes } from './parsers/file-types';
  import type { ParsedEvent, Location, EventType, Team } from '@types';

  interface Props {
    isAdmin?: boolean;
    teams?: Team[];
    fixedTeamId?: string | null;
  }

  let { isAdmin = false, teams = [], fixedTeamId = null }: Props = $props();

  // False once this upload is no longer shown: a parser that fails to load after the user
  // moved to another page must not reload that page. Unmounting is not enough on its own:
  // the router keeps the old page mounted while the next one loads, so the path counts too.
  const pagePath = location.pathname;
  let mounted = true;
  $effect(() => () => {
    mounted = false;
  });
  const isActive = () => mounted && location.pathname === pagePath;

  let selectedFile = $state<File | null>(null);
  let parsedEvents = $state<ParsedEvent[]>([]);
  let error = $state('');
  let success = $state('');
  let info = $state('');
  let parsing = $state(false);
  let importing = $state(false);
  let step = $state<'edit' | 'confirm'>('edit');
  let currentEventIndex = $state(0);
  // Parsed events that are certainly in the calendar already, and events the user took out of the review.
  let skippedDuplicates = $state<SkippedDuplicate[]>([]);
  let dismissedEvents = $state<DismissedEvent[]>([]);

  let allLocations = $state<Location[]>([]);
  let allEventTypes = $state<EventType[]>([]);
  let unknownLocations = $state<Map<string, string | null>>(new Map());
  let locationResolutions: Record<string, {
    action: 'match' | 'create' | 'skip';
    locationId?: string;
    newName?: string;
    city?: string;
    address?: string;
    country?: string;
    mapsUrl?: string;
    mapsConfirmed?: boolean;
  }> = $state({});
  let creatingLocations = false;

  let publicEventTypes = $state<EventType[]>([]);
  // Seeded once from the prop; the user can pick another team afterwards.
  let selectedTeamId = $state(untrack(() => fixedTeamId) ?? '');

  let user = $derived($authStore.user);
  let showTeamSelector = $derived(isAdmin && !fixedTeamId);
  let teamOptions = $derived([
    { value: '', label: 'Public (no team)' },
    ...teams.map(t => ({ value: t.id, label: t.name })),
  ]);

  let availableEventTypes = $derived(fixedTeamId
    ? allEventTypes.filter(et => et.team_id === fixedTeamId || et.team_id === null)
    : selectedTeamId
      ? allEventTypes.filter(et => et.team_id === selectedTeamId || et.team_id === null)
      : publicEventTypes);

  let eventTypeOptions = $derived([
    { value: '', label: '-- Select type --' },
    ...availableEventTypes.map(et => ({ value: et.id, label: et.name })),
  ]);

  let currentEvent = $derived(parsedEvents[currentEventIndex] ?? null);

  let locationSelectOptions = $derived(allLocations.map(loc => ({ value: loc.id, label: loc.name })));

  async function handleFileSelected(file: File) {
    selectedFile = file;
    error = '';
    success = '';
    resetReview();

    try {
      parsing = true;
      await loadEventTypes();
      // Loaded on demand so pages without an import never download the parsers.
      const { parseFile } = await importOrReload('parser', () => import('./parsers/file-parser'), isActive);
      parsedEvents = await parseFile(selectedFile, isActive);
      if (parsedEvents.length === 0) {
        error = 'No events found in the file.';
        selectedFile = null;
        return;
      }
      assignDefaultEventTypeIds();
      await applyExistingEventMatching();
      if (parsedEvents.length === 0) {
        info = skippedDuplicates.length === 1
          ? 'The only event in this file already exists. There is nothing to import.'
          : `All ${skippedDuplicates.length} events in this file already exist. There is nothing to import.`;
        selectedFile = null;
        return;
      }
      await detectUnknownLocations();
    } catch (err) {
      error = toUserMessage(err, 'Failed to parse file');
      selectedFile = null;
      // No half-matched review is left behind: without a file the import could not run anyway.
      resetReview();
    } finally {
      parsing = false;
    }
  }

  function resetReview() {
    parsedEvents = [];
    skippedDuplicates = [];
    dismissedEvents = [];
    info = '';
    unknownLocations = new Map();
    locationResolutions = {};
    currentEventIndex = 0;
    step = 'edit';
  }

  /**
   * Leaves certain duplicates out of the review (the existing event stays as it is) and attaches the
   * candidates to doubtful events, so the user decides on those.
   */
  async function applyExistingEventMatching() {
    let existing;
    try {
      existing = await ImportService.getExistingEvents(fixedTeamId || selectedTeamId || undefined);
    } catch (err) {
      throw new Error(toUserMessage(err, 'Failed to check the existing events'));
    }
    const matches = classifyParsedEvents(parsedEvents, existing);
    const paired = parsedEvents.map((event, i) => ({ event, match: matches[i] }));
    skippedDuplicates = paired
      .filter(({ match }) => match.status === 'duplicate')
      .map(({ event, match }) => ({ event, existing: match.candidates[0] }));
    parsedEvents = paired
      .filter(({ match }) => match.status !== 'duplicate')
      .map(({ event, match }, order) => ({ ...event, review_order: order, ...(match.status === 'doubt' ? { match } : {}) }));
  }

  // Existing events another parsed event already updates: two rows must not write to the same event.
  let takenByOthers = $derived(new Set(
    parsedEvents.flatMap((e, i) => (i !== currentEventIndex && e.match?.decision === 'update' && e.match.matchId ? [e.match.matchId] : []))
  ));

  function chooseUpdate(existingId: string) {
    if (!currentEvent?.match || takenByOthers.has(existingId)) return;
    parsedEvents[currentEventIndex] = {
      ...currentEvent,
      match: { ...currentEvent.match, decision: 'update', matchId: existingId },
    };
  }

  function chooseAddAsNew() {
    if (!currentEvent?.match) return;
    parsedEvents[currentEventIndex] = {
      ...currentEvent,
      match: { ...currentEvent.match, decision: 'new', matchId: undefined },
    };
  }

  function dismissEvent(index: number, reason: DismissedEvent['reason'] = 'dismissed') {
    const event = parsedEvents[index];
    if (!event) return;
    const rest = parsedEvents.filter((_, i) => i !== index);
    if (rest.length === 0) {
      resetReview();
      selectedFile = null;
      info = 'No events left to import.';
      return;
    }
    dismissedEvents = [...dismissedEvents, { event: $state.snapshot(event), reason }];
    parsedEvents = rest;
    currentEventIndex = Math.min(currentEventIndex > index ? currentEventIndex - 1 : currentEventIndex, rest.length - 1);
  }

  function restoreEvent(dismissedIndex: number) {
    const item = dismissedEvents[dismissedIndex];
    if (!item || importing) return;
    // A kept event goes back undecided, and so does one whose update target another event has taken since.
    const taken = parsedEvents.some(e => e.match?.decision === 'update' && e.match.matchId && e.match.matchId === item.event.match?.matchId);
    const event: ParsedEvent = item.event.match && (item.reason === 'kept' || taken)
      ? { ...item.event, match: { ...item.event.match, decision: undefined, matchId: undefined } }
      : item.event;
    // Back before the first event that originally came after it, whatever was dismissed in between.
    const firstLater = parsedEvents.findIndex(e => (e.review_order ?? 0) > (event.review_order ?? 0));
    const at = firstLater === -1 ? parsedEvents.length : firstLater;
    parsedEvents = [...parsedEvents.slice(0, at), event, ...parsedEvents.slice(at)];
    dismissedEvents = dismissedEvents.filter((_, i) => i !== dismissedIndex);
    currentEventIndex = at;
    step = 'edit';
  }

  async function loadEventTypes() {
    allEventTypes = await EventsService.getEventTypes();
    publicEventTypes = allEventTypes.filter(et => !et.team_id);
  }

  function matchEventType(rawType: string): string | undefined {
    const trimmed = rawType.toLowerCase().trim();
    if (!trimmed) return undefined;

    const exact = availableEventTypes.find(et => et.name.toLowerCase() === trimmed);
    if (exact) return exact.id;

    const partial = availableEventTypes.find(et => {
      const etName = et.name.toLowerCase();
      return trimmed.includes(etName) || etName.includes(trimmed);
    });
    if (partial) return partial.id;

    const words = trimmed.split(/\s+/).filter(w => w.length >= 3);
    const wordMatch = availableEventTypes.find(et => {
      const etWords = et.name.toLowerCase().split(/\s+/);
      return words.some(w => etWords.some(ew => ew.includes(w) || w.includes(ew)));
    });
    if (wordMatch) return wordMatch.id;

    return undefined;
  }

  function assignDefaultEventTypeIds() {
    for (const event of parsedEvents) {
      if (event.event_type) {
        const matched = matchEventType(event.event_type);
        if (matched) {
          event.event_type_id = matched;
        }
      }
      if (!event.event_type_id || !availableEventTypes.some(et => et.id === event.event_type_id)) {
        event.event_type_id = availableEventTypes[0]?.id ?? '';
      }
    }
    autoGenerateTrainingTitles();
  }

  function autoGenerateTrainingTitles() {
    for (const event of parsedEvents) {
      const eventType = allEventTypes.find(et => et.id === event.event_type_id);
      if (!eventType) continue;
      const typeName = eventType.name.toLowerCase();
      const isTraining = typeName.includes('training') || typeName.includes('coaching');
      if (!isTraining) continue;

      const locText = event.location?.trim();
      if (locText) {
        const currentTitle = event.title?.trim() ?? '';
        const alreadyCombined = currentTitle.toLowerCase().includes(locText.toLowerCase()) ||
          locText.toLowerCase().includes(currentTitle.toLowerCase());
        if (!alreadyCombined || !currentTitle) {
          event.title = `${eventType.name} - ${locText}`;
        }
      } else if (!event.title?.trim()) {
        event.title = eventType.name;
      }
    }
  }

  function setEventTypeForCurrent(eventTypeId: string) {
    if (currentEvent) {
      parsedEvents[currentEventIndex] = { ...currentEvent, event_type_id: eventTypeId };
      parsedEvents = parsedEvents;
    }
  }

  function updateCurrentEvent(field: keyof ParsedEvent, value: string) {
    if (currentEvent) {
      parsedEvents[currentEventIndex] = { ...currentEvent, [field]: value };
      parsedEvents = parsedEvents;
    }
  }

  function inputTargetValue(e: Event): string {
    return (e.currentTarget as HTMLInputElement).value;
  }

  function selectTargetValue(e: Event): string {
    return (e.currentTarget as HTMLSelectElement).value;
  }

  function textareaTargetValue(e: Event): string {
    return (e.currentTarget as HTMLTextAreaElement).value;
  }

  async function detectUnknownLocations() {
    allLocations = await EventsService.getLocations();
    const locationMap = new Map(allLocations.map(loc => [loc.name.toLowerCase().trim(), loc.id]));
    const seen = new Set<string>();
    const unknowns = new Map<string, string | null>();

    for (const event of parsedEvents) {
      const locationText = event.location?.trim();
      if (!locationText || seen.has(locationText.toLowerCase())) continue;
      seen.add(locationText.toLowerCase());

      const locationLower = locationText.toLowerCase();
      let matched = locationMap.get(locationLower);

      if (!matched) {
        for (const [locName, locId] of locationMap.entries()) {
          if (locationLower.includes(locName) || locName.includes(locationLower)) {
            matched = locId;
            break;
          }
        }
      }

      if (!matched) {
        unknowns.set(locationText, null);
        locationResolutions[locationText] = { action: 'skip', mapsConfirmed: false };
      }
    }

    unknownLocations = unknowns;
  }

  let currentLocationText = $derived(currentEvent?.location?.trim() ?? '');
  let currentLocationIsUnknown = $derived(currentLocationText !== '' && unknownLocations.has(currentLocationText));

  // Unknown locations that a remaining event still uses: a dismissed event's location needs no decision.
  let activeUnknownLocations = $derived(Array.from(unknownLocations.keys()).filter(loc =>
    parsedEvents.some(e => e.location?.trim().toLowerCase() === loc.toLowerCase())
  ));

  let hasUnresolvedLocations = $derived(activeUnknownLocations.length > 0 &&
    activeUnknownLocations.some(loc =>
      locationResolutions[loc]?.action === 'match' && !locationResolutions[loc]?.locationId
    ));

  let hasUnconfirmedMaps = $derived(activeUnknownLocations.some(loc => {
    const r = locationResolutions[loc];
    return r?.action === 'create' && !r?.mapsConfirmed;
  }));

  let allEventTypesAssigned = $derived(parsedEvents.length > 0 && parsedEvents.every(e => e.event_type_id));
  let undecidedMatches = $derived(parsedEvents.filter(e => e.match && !e.match.decision).length);

  let canProceedToConfirm = $derived(parsedEvents.length > 0 && !hasUnresolvedLocations && !importing && !parsing && allEventTypesAssigned && undecidedMatches === 0);
  let canImport = $derived(step === 'confirm' && !hasUnconfirmedMaps && !importing && undecidedMatches === 0);

  let currentEventReady = $derived(currentEvent && (currentEvent.event_type_id || '') !== '' &&
    (!currentLocationIsUnknown ||
     locationResolutions[currentLocationText]?.action !== 'match' ||
     locationResolutions[currentLocationText]?.locationId));

  function setResolutionAction(locationText: string, action: 'match' | 'create' | 'skip') {
    const existing = locationResolutions[locationText];
    locationResolutions[locationText] = { ...existing, action, mapsConfirmed: action === 'create' ? false : (existing?.mapsConfirmed ?? false) };
    if (action === 'create') {
      generateMapsUrl(locationText);
    }
    locationResolutions = { ...locationResolutions };
  }

  function setMatchLocation(locationText: string, locationId: string) {
    locationResolutions[locationText] = { ...locationResolutions[locationText], action: 'match', locationId };
    locationResolutions = { ...locationResolutions };
  }

  function setCreateLocationField(locationText: string, field: 'newName' | 'city' | 'address' | 'country', value: string) {
    locationResolutions[locationText] = {
      ...locationResolutions[locationText],
      action: 'create',
      [field]: value,
      mapsConfirmed: false,
    };
    locationResolutions = { ...locationResolutions };
  }

  function generateMapsUrl(locationText: string) {
    const r = locationResolutions[locationText];
    const parts = [
      r?.newName?.trim() || locationText,
      r?.address?.trim(),
      r?.city?.trim(),
      r?.country?.trim(),
    ].filter(Boolean);
    const locationQuery = parts.join(', ');
    const query = `BMX parcour near ${locationQuery}`;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    locationResolutions[locationText] = { ...r, mapsUrl: url, mapsConfirmed: false };
    locationResolutions = { ...locationResolutions };
  }

  function confirmMapsUrl(locationText: string) {
    const r = locationResolutions[locationText];
    if (!r) return;
    generateMapsUrl(locationText);
    locationResolutions[locationText] = { ...locationResolutions[locationText], mapsConfirmed: true };
    locationResolutions = { ...locationResolutions };
  }

  function regenerateMapsUrl(locationText: string) {
    const r = locationResolutions[locationText];
    if (!r) return;
    const parts = [
      r?.newName?.trim() || locationText,
      r?.address?.trim(),
      r?.city?.trim(),
      r?.country?.trim(),
    ].filter(Boolean);
    const locationQuery = parts.join(', ');
    const query = `BMX parcour near ${locationQuery}`;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    locationResolutions[locationText] = { ...r, mapsUrl: url, mapsConfirmed: false };
    locationResolutions = { ...locationResolutions };
  }

  async function resolveLocations(): Promise<void> {
    creatingLocations = true;
    try {
      const active = new Set(activeUnknownLocations);
      for (const [locationText, resolution] of Object.entries(locationResolutions).filter(([loc]) => active.has(loc))) {
        if (resolution.action === 'create') {
          const newLoc = await EventsService.createLocation({
            name: resolution.newName?.trim() || locationText,
            city: resolution.city?.trim() || undefined,
            address: resolution.address?.trim() || undefined,
            country: resolution.country?.trim() || undefined,
            maps_url: resolution.mapsUrl || undefined,
          });
          for (const event of parsedEvents) {
            if (event.location?.trim().toLowerCase() === locationText.toLowerCase()) {
              event.location_id = newLoc.id;
            }
          }
          allLocations = [...allLocations, newLoc];
        } else if (resolution.action === 'match' && resolution.locationId) {
          for (const event of parsedEvents) {
            if (event.location?.trim().toLowerCase() === locationText.toLowerCase()) {
              event.location_id = resolution.locationId;
            }
          }
        }
      }
    } catch (err) {
      throw new Error(toUserMessage(err, 'Failed to create location'));
    } finally {
      creatingLocations = false;
    }
  }

  function goToEvent(index: number) {
    if (index >= 0 && index < parsedEvents.length) {
      currentEventIndex = index;
    }
  }

  function nextEvent() {
    if (currentEventIndex < parsedEvents.length - 1) {
      currentEventIndex++;
    }
  }

  function prevEvent() {
    if (currentEventIndex > 0) {
      currentEventIndex--;
    }
  }

  function proceedToConfirm() {
    step = 'confirm';
    for (const locText of Array.from(unknownLocations.keys())) {
      const r = locationResolutions[locText];
      if (r?.action === 'create' && !r?.mapsUrl) {
        generateMapsUrl(locText);
      }
    }
  }

  function backToEdit() {
    step = 'edit';
  }

  function jumpToEvent(index: number) {
    currentEventIndex = index;
    step = 'edit';
  }

  async function handleImport() {
    if (!selectedFile || parsedEvents.length === 0) return;

    const userId = user?.id || '';

    try {
      importing = true;
      importStore.setUploading(true);
      error = '';
      success = '';
      info = '';

      if (activeUnknownLocations.length > 0) {
        await resolveLocations();
      }

      const teamId = fixedTeamId || selectedTeamId || undefined;

      const result = await ImportService.importEvents(
        parsedEvents,
        selectedFile.name,
        userId,
        teamId
      );

      const skippedCount = skippedDuplicates.length + dismissedEvents.filter(e => e.reason === 'kept').length;
      const summary = `${result.added} added, ${result.updated} updated${skippedCount > 0 ? `, ${skippedCount} existing skipped` : ''}`;
      if (result.success) {
        success = `Successfully imported events (${summary}).`;
      } else {
        success = `Imported events with ${result.errors.length} errors (${summary}).`;
        if (result.errors.length > 0) {
          error = result.errors.map(e => `Row ${e.row}: ${e.error}`).join('\n');
        }
      }

      selectedFile = null;
      resetReview();
    } catch (err) {
      error = toUserMessage(err, 'Failed to import events');
    } finally {
      importing = false;
      importStore.setUploading(false);
    }
  }

  function handleCancel() {
    selectedFile = null;
    error = '';
    success = '';
    resetReview();
  }

  function getEventTypeName(eventTypeId: string | undefined): string {
    if (!eventTypeId) return 'Not set';
    const et = allEventTypes.find(e => e.id === eventTypeId);
    return et?.name ?? 'Unknown';
  }

  function getLocationResolutionSummary(locText: string): string {
    const r = locationResolutions[locText];
    if (!r) return 'Skipped';
    if (r.action === 'skip') return 'Skipped (no link)';
    if (r.action === 'match') {
      const loc = allLocations.find(l => l.id === r.locationId);
      return loc ? `Matched: ${loc.name}` : 'Matched';
    }
    if (r.action === 'create') {
      return `New: ${r.newName?.trim() || locText}`;
    }
    return '';
  }

  function getMatchSummary(event: ParsedEvent): string {
    const match = event.match;
    if (!match?.decision) return 'Possible duplicate: choose what to do';
    if (match.decision === 'new') return 'Possible duplicate: will be added as a new event';
    const target = match.candidates.find(c => c.id === match.matchId);
    return target ? `Will update "${target.title}" (${target.date})` : 'Will update an existing event';
  }

  function isEventComplete(index: number): boolean {
    const event = parsedEvents[index];
    if (!event) return false;
    if (!event.event_type_id) return false;
    if (event.match && !event.match.decision) return false;
    const locText = event.location?.trim();
    if (locText && unknownLocations.has(locText)) {
      const r = locationResolutions[locText];
      if (r?.action === 'match' && !r.locationId) return false;
    }
    return true;
  }

  let completedCount = $derived(parsedEvents.filter((_, i) => isEventComplete(i)).length);
</script>

<div class="document-upload">
  <p class="section-description">
    Upload a CSV, Excel, iCalendar, PDF, or image file to bulk import events. Supported formats: CSV, XLSX, XLS, ICS, PDF, JPG, PNG, WebP
  </p>

  {#if showTeamSelector}
    <div class="team-selector">
      <Select
        label="Assign to team"
        bind:value={selectedTeamId}
        disabled={parsing || parsedEvents.length > 0}
        options={teamOptions}
        placeholder="Public (no team)"
      />
    </div>
  {/if}

  {#if error}
    <Alert type="danger" message={error} />
  {/if}

  {#if success}
    <Alert type="success" message={success} />
  {/if}

  {#if info}
    <Alert type="info" message={info} />
  {/if}

  <ImportReviewLists skipped={skippedDuplicates} dismissed={dismissedEvents} onrestore={restoreEvent} disabled={importing} />

  {#if parsing}
    <div class="parsing-container">
      <LoadingSpinner size="lg" />
      <p>Parsing file...</p>
    </div>
  {:else if parsedEvents.length > 0}
    {#if step === 'edit'}
      <div class="editor-container">
        <div class="editor-header">
          <div class="editor-header-left">
            <h3 class="editor-title">Event {currentEventIndex + 1} of {parsedEvents.length}</h3>
            <span class="progress-pill">{completedCount}/{parsedEvents.length} complete</span>
          </div>
          <div class="editor-header-actions">
            <Button variant="ghost" size="sm" onclick={() => dismissEvent(currentEventIndex)} disabled={importing}>
              Dismiss event
            </Button>
            <Button variant="ghost" size="sm" onclick={handleCancel} disabled={importing}>
              Cancel
            </Button>
          </div>
        </div>

        <div class="progress-bar">
          <div class="progress-bar-fill" style="width: {((currentEventIndex + 1) / parsedEvents.length) * 100}%"></div>
        </div>

        {#if currentEvent?.match}
          <DuplicatePanel
            match={currentEvent.match}
            taken={takenByOthers}
            onupdate={chooseUpdate}
            onaddnew={chooseAddAsNew}
            onkeep={() => dismissEvent(currentEventIndex, 'kept')}
          />
        {/if}

        {#if currentEvent}
          <div class="event-card" class:complete={isEventComplete(currentEventIndex)}>
            <div class="event-card-header">
              <div class="event-card-title-row">
                <Input
                  label="Title"
                  value={currentEvent.title}
                  oninput={(e) => updateCurrentEvent('title', inputTargetValue(e))}
                />
              </div>
              <div class="event-card-dates">
                <Input
                  label="Date"
                  type="date"
                  value={currentEvent.date}
                  oninput={(e) => updateCurrentEvent('date', inputTargetValue(e))}
                />
                <Input
                  label="End Date"
                  type="date"
                  value={currentEvent.end_date ?? ''}
                  oninput={(e) => updateCurrentEvent('end_date', inputTargetValue(e))}
                />
              </div>
              <div class="event-card-dates">
                <Input
                  label="Start Time"
                  type="time"
                  value={currentEvent.start_time ?? ''}
                  oninput={(e) => updateCurrentEvent('start_time', inputTargetValue(e))}
                />
                <Input
                  label="End Time"
                  type="time"
                  value={currentEvent.end_time ?? ''}
                  oninput={(e) => updateCurrentEvent('end_time', inputTargetValue(e))}
                />
              </div>
            </div>

            <div class="event-card-body">
              <div class="field-group">
                <label class="field-label" for="event-type-select">Event type</label>
                <Select
                  id="event-type-select"
                  value={currentEvent.event_type_id ?? ''}
                  options={eventTypeOptions}
                  onchange={(e) => setEventTypeForCurrent(selectTargetValue(e))}
                />
              </div>

              <div class="field-group">
                <label class="field-label" for="event-location-input">Location</label>
                <Input
                  id="event-location-input"
                  value={currentEvent.location ?? ''}
                  placeholder="Location name"
                  oninput={(e) => updateCurrentEvent('location', inputTargetValue(e))}
                />
              </div>

              {#if currentLocationIsUnknown}
                <div class="location-resolution-inline">
                  <div class="resolution-notice">
                    <span class="resolution-notice-icon">!</span>
                    <span>This location was not found in the database. Choose how to handle it.</span>
                  </div>

                  <div class="resolution-tabs">
                    <button
                      class="resolution-tab"
                      class:active={locationResolutions[currentLocationText]?.action === 'match'}
                      onclick={() => setResolutionAction(currentLocationText, 'match')}
                    >
                      Match existing
                    </button>
                    <button
                      class="resolution-tab"
                      class:active={locationResolutions[currentLocationText]?.action === 'create'}
                      onclick={() => setResolutionAction(currentLocationText, 'create')}
                    >
                      Create new
                    </button>
                    <button
                      class="resolution-tab"
                      class:active={locationResolutions[currentLocationText]?.action === 'skip'}
                      onclick={() => setResolutionAction(currentLocationText, 'skip')}
                    >
                      Skip
                    </button>
                  </div>

                  {#if locationResolutions[currentLocationText]?.action === 'match'}
                    <Select
                      value={locationResolutions[currentLocationText]?.locationId ?? ''}
                      options={locationSelectOptions}
                      placeholder="Select a location"
                      onchange={(e) => setMatchLocation(currentLocationText, selectTargetValue(e))}
                    />
                  {:else if locationResolutions[currentLocationText]?.action === 'create'}
                    <div class="create-fields">
                      <Input
                        label="Location name"
                        value={locationResolutions[currentLocationText]?.newName ?? currentLocationText}
                        oninput={(e) => setCreateLocationField(currentLocationText, 'newName', inputTargetValue(e))}
                      />
                      <Input
                        label="City"
                        value={locationResolutions[currentLocationText]?.city ?? ''}
                        oninput={(e) => setCreateLocationField(currentLocationText, 'city', inputTargetValue(e))}
                      />
                      <Input
                        label="Address"
                        value={locationResolutions[currentLocationText]?.address ?? ''}
                        oninput={(e) => setCreateLocationField(currentLocationText, 'address', inputTargetValue(e))}
                      />
                      <Input
                        label="Country"
                        value={locationResolutions[currentLocationText]?.country ?? ''}
                        oninput={(e) => setCreateLocationField(currentLocationText, 'country', inputTargetValue(e))}
                      />
                    </div>
                    <div class="maps-preview">
                      <div class="maps-preview-label">Google Maps link:</div>
                      {#if locationResolutions[currentLocationText]?.mapsUrl}
                        <a
                          href={locationResolutions[currentLocationText]?.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          class="maps-link"
                        >
                          {locationResolutions[currentLocationText]?.mapsUrl}
                        </a>
                        {#if locationResolutions[currentLocationText]?.mapsConfirmed}
                          <span class="maps-confirmed">Confirmed</span>
                        {:else}
                          <div class="maps-confirm-actions">
                            <Button
                              variant="primary"
                              size="sm"
                              onclick={() => confirmMapsUrl(currentLocationText)}
                            >
                              Confirm link
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onclick={() => regenerateMapsUrl(currentLocationText)}
                            >
                              Regenerate
                            </Button>
                          </div>
                        {/if}
                      {:else}
                        <Button
                          variant="ghost"
                          size="sm"
                          onclick={() => generateMapsUrl(currentLocationText)}
                        >
                          Generate Maps link
                        </Button>
                      {/if}
                    </div>
                  {:else if locationResolutions[currentLocationText]?.action === 'skip'}
                    <p class="resolution-skip-hint">This event will be imported without a linked location.</p>
                  {/if}
                </div>
              {/if}

              <div class="field-group">
                <label class="field-label" for="event-desc-input">Description</label>
                <textarea
                  id="event-desc-input"
                  class="event-desc"
                  value={currentEvent.description ?? ''}
                  placeholder="Optional description"
                  oninput={(e) => updateCurrentEvent('description', textareaTargetValue(e))}
                  rows="3"
                ></textarea>
              </div>
            </div>
          </div>
        {/if}

        <div class="event-nav-dots">
          {#each parsedEvents as _, i}
            <button
              class="nav-dot"
              class:active={i === currentEventIndex}
              class:done={isEventComplete(i)}
              onclick={() => goToEvent(i)}
              aria-label="Go to event {i + 1}"
            >
              {i + 1}
            </button>
          {/each}
        </div>

        {#if undecidedMatches > 0}
          <p class="match-hint">
            {undecidedMatches} possible {undecidedMatches === 1 ? 'duplicate needs' : 'duplicates need'} a choice before you can continue.
          </p>
        {/if}

        <div class="editor-actions">
          <Button
            variant="ghost"
            size="md"
            onclick={prevEvent}
            disabled={currentEventIndex === 0}
          >
            Previous
          </Button>
          {#if currentEventIndex < parsedEvents.length - 1}
            <Button
              variant="primary"
              size="md"
              onclick={nextEvent}
            >
              Next Event
            </Button>
          {:else}
            <Button
              variant="primary"
              size="md"
              onclick={proceedToConfirm}
              disabled={!canProceedToConfirm}
            >
              Review & Confirm
            </Button>
          {/if}
        </div>
      </div>
    {:else if step === 'confirm'}
      <div class="confirm-container">
        <h3 class="confirm-title">Confirm Import</h3>
        <p class="confirm-hint">
          Review the details below. Click any event to edit it, or click "Import Events" to finalize.
        </p>

        <div class="confirm-summary">
          <div class="confirm-summary-row">
            <span class="confirm-label">File:</span>
            <span>{selectedFile?.name}</span>
          </div>
          <div class="confirm-summary-row">
            <span class="confirm-label">Events:</span>
            <span>{parsedEvents.length}</span>
          </div>
          <div class="confirm-summary-row">
            <span class="confirm-label">Team:</span>
            <span>{fixedTeamId ? teams.find(t => t.id === fixedTeamId)?.name ?? 'Team' : selectedTeamId ? teams.find(t => t.id === selectedTeamId)?.name ?? 'Team' : 'Public (no team)'}</span>
          </div>
        </div>

        <div class="confirm-events">
          {#each parsedEvents as event, i}
            <div class="confirm-event-item">
            <button class="confirm-event-row" onclick={() => jumpToEvent(i)}>
              <span class="confirm-event-main">
                <strong class="confirm-event-title">{event.title}</strong>
                <span class="confirm-event-date">{event.date}{#if event.end_date} – {event.end_date}{/if}</span>
                <span class="confirm-event-details">
                  <span class="confirm-detail-label">Type:</span> {getEventTypeName(event.event_type_id)}
                  <span class="confirm-detail-sep" aria-hidden="true">·</span>
                  <span class="confirm-detail-label">Location:</span> {event.location || 'TBD'}
                  {#if event.location && unknownLocations.has(event.location.trim())}
                    ({getLocationResolutionSummary(event.location.trim())})
                  {/if}
                </span>
                {#if event.match}
                  <span class="confirm-event-match" class:undecided={!event.match.decision}>{getMatchSummary(event)}</span>
                {/if}
              </span>
              <span class="confirm-edit-hint">Edit</span>
            </button>
            <Button variant="ghost" size="sm" disabled={importing} onclick={() => dismissEvent(i)}>
              Dismiss
            </Button>
            </div>
          {/each}
        </div>

        {#if hasUnconfirmedMaps}
          <Alert type="warning" message="Some Google Maps links need confirmation before importing." />
        {/if}

        <div class="preview-actions">
          <Button
            variant="primary"
            size="md"
            disabled={!canImport}
            onclick={handleImport}
          >
            {importing ? 'Importing...' : 'Import Events'}
          </Button>
          <Button variant="ghost" size="md" disabled={importing} onclick={backToEdit}>
            Back
          </Button>
        </div>
      </div>
    {/if}
  {:else}
    <FileUpload
      accept={getSupportedFileTypes()}
      label="Upload Event Calendar"
      onfileselected={handleFileSelected}
      disabled={parsing || importing}
    />
  {/if}
</div>

<style>
  .document-upload {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .section-description {
    font-size: var(--font-size-base);
    color: var(--color-text-secondary);
    margin: 0;
    padding-top: var(--spacing-md);
  }

  .team-selector {
    max-width: 320px;
  }

  .parsing-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spacing-md);
    padding: var(--spacing-2xl);
  }

  /* Event editor */
  .editor-container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
    background-color: var(--color-bg-secondary);
    border-radius: var(--border-radius-lg);
  }

  .editor-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-md);
  }

  .editor-header-left {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
  }

  .editor-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .progress-pill {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: 20px;
    padding: var(--spacing-xxs) var(--spacing-sm);
    white-space: nowrap;
  }

  .progress-bar {
    height: 4px;
    background: var(--color-bg-primary);
    border-radius: 2px;
    overflow: hidden;
  }

  .progress-bar-fill {
    height: 100%;
    background: var(--color-primary);
    transition: width 0.3s ease;
  }

  .event-card {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
    background-color: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
  }

  .event-card.complete {
    border-color: var(--color-success);
  }

  .event-card-header {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding-bottom: var(--spacing-sm);
    border-bottom: 1px solid var(--color-border);
  }

  .event-card-dates {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-sm);
  }

  .event-card-body {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .field-label {
    display: block;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }

  .event-desc {
    width: 100%;
    padding: var(--spacing-sm) var(--spacing-sm-plus);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm, 4px);
    font-family: inherit;
    font-size: var(--font-size-sm);
    resize: vertical;
    box-sizing: border-box;
    background: var(--color-bg-primary);
    color: var(--color-text-primary);
  }

  .event-desc:focus {
    outline: none;
    border-color: var(--color-primary);
  }

  /* Location resolution inline */
  .location-resolution-inline {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md);
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
  }

  .resolution-notice {
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .resolution-notice-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--color-warning);
    color: var(--color-text-on-accent);
    font-size: 12px;
    font-weight: bold;
    flex-shrink: 0;
  }

  .resolution-tabs {
    display: flex;
    gap: var(--spacing-xs);
  }

  .resolution-tab {
    padding: var(--spacing-xxs) var(--spacing-sm);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background-color: var(--color-bg-primary);
    color: var(--color-text-secondary);
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .resolution-tab:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  .resolution-tab.active {
    background-color: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .resolution-skip-hint {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
    margin: 0;
  }

  .create-fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-sm);
  }

  .maps-preview {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    padding: var(--spacing-sm);
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-sm);
  }

  .maps-preview-label {
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
  }

  .maps-link {
    font-size: var(--font-size-xs);
    color: var(--color-primary);
    word-break: break-all;
    text-decoration: underline;
  }

  .maps-confirmed {
    font-size: var(--font-size-xs);
    color: var(--color-success);
    font-weight: var(--font-weight-medium);
  }

  .maps-confirm-actions {
    display: flex;
    gap: var(--spacing-xs);
  }

  /* Navigation dots */
  .event-nav-dots {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    justify-content: center;
    padding: var(--spacing-xs) 0;
  }

  .nav-dot {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1px solid var(--color-border);
    background: var(--color-bg-primary);
    color: var(--color-text-muted);
    font-size: 11px;
    font-weight: var(--font-weight-medium);
    cursor: pointer;
    transition: all 0.15s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .nav-dot:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  .nav-dot.active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-text-on-accent);
  }

  .nav-dot.done {
    border-color: var(--color-success);
    color: var(--color-success);
  }

  .nav-dot.done.active {
    background: var(--color-success);
    color: var(--color-text-on-accent);
  }

  .editor-actions {
    display: flex;
    justify-content: space-between;
    gap: var(--spacing-md);
    margin-top: var(--spacing-xs);
  }

  /* Confirm step */
  .confirm-container {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-lg);
    background-color: var(--color-bg-secondary);
    border-radius: var(--border-radius-lg);
  }

  .confirm-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .confirm-hint {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
  }

  .confirm-summary {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
    padding: var(--spacing-md);
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-md);
  }

  .confirm-summary-row {
    display: flex;
    gap: var(--spacing-sm);
    font-size: var(--font-size-sm);
  }

  .confirm-label {
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    min-width: 80px;
  }

  .confirm-events {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    max-height: 400px;
    overflow-y: auto;
  }

  /* A <button>: set font and colour explicitly, buttons don't inherit them. */
  .confirm-event-item {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
  }

  .confirm-event-match {
    color: var(--color-warning);
    font-size: var(--font-size-xs);
  }

  .confirm-event-match:not(.undecided) {
    color: var(--color-text-secondary);
  }

  .match-hint {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .editor-header-actions {
    display: flex;
    gap: var(--spacing-xs);
  }

  .confirm-event-row {
    flex: 1;
    min-width: 0;
    padding: var(--spacing-sm) var(--spacing-md);
    font: inherit;
    font-size: var(--font-size-sm);
    color: var(--color-text-primary);
    background-color: var(--color-bg-primary);
    border-radius: var(--border-radius-md);
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--spacing-md);
    border: 1px solid transparent;
    cursor: pointer;
    transition: border-color 0.15s ease;
    text-align: left;
    width: 100%;
  }

  .confirm-event-row:hover {
    border-color: var(--color-primary);
  }

  .confirm-event-main {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
  }

  .confirm-event-date {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
  }

  .confirm-event-title {
    color: var(--color-text-primary);
  }

  .confirm-event-details {
    color: var(--color-text-secondary);
    font-size: var(--font-size-xs);
  }

  .confirm-detail-sep {
    color: var(--color-text-muted);
    margin-inline: var(--spacing-xxs);
  }

  .confirm-detail-label {
    color: var(--color-text-muted);
  }

  .confirm-edit-hint {
    font-size: var(--font-size-xs);
    color: var(--color-primary);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
  }

  .preview-actions {
    display: flex;
    gap: var(--spacing-md);
    margin-top: var(--spacing-md);
  }

  @media (max-width: 640px) {
    .create-fields,
    .event-card-dates {
      grid-template-columns: 1fr;
    }

    .editor-actions {
      flex-direction: column-reverse;
    }
  }
</style>
