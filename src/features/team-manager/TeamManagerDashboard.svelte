<script lang="ts">
  import { onMount } from 'svelte';
  import { Card, Button, Input, Select, Alert, LoadingSpinner, EventTypeBadge } from '@ui';
  import { LocationPicker, DocumentUpload } from '@shared';
  import { authStore } from '@core/stores';
  import TeamMemberManager from './TeamMemberManager.svelte';
  import { EventsService, TeamService } from '@core/services';
  import type { TeamMemberWithEmail } from '@core/services';
  import { supabase } from '@data';
  import { getInitialTeamExpandedState, formatDate, toUserMessage } from '@shared/utils';
  import type { EventWithDetails, EventType, Location, Team } from '@types';

  let allEvents = $state<EventWithDetails[]>([]);
  let locations = $state<Location[]>([]);
  let globalEventTypes = $state<EventType[]>([]);
  let teamEventTypes = $state<EventType[]>([]);
  let selectedEventTypeId = $state('');
  // The event's current type when it is not one of the team's (a public type, say), so it stays selectable.
  let outsideType = $state<{ id: string; name: string } | null>(null);
  // An empty choice means the first type; a chosen id that is not a type of this team (an event's old
  // public type, say) gives none, so saving leaves the event's type alone.
  let teamEventType = $derived(
    selectedEventTypeId
      ? (teamEventTypes.find((t) => t.id === selectedEventTypeId) ?? null)
      : (teamEventTypes[0] ?? null),
  );
  let allTeams = $state<Team[]>([]);
  let selectedTeamId = $state('');
  let loading = $state(false);
  let error = $state('');
  let successMessage = $state('');

  let members: TeamMemberWithEmail[] = [];
  let loadingMembers = false;
  let removingMemberId = $state<string | null>(null);
  let confirmingRemoveId = $state<string | null>(null);
  let memberError = $state('');
  let memberSuccess = $state('');

  let showForm = $state(false);
  let editingEvent = $state<EventWithDetails | null>(null);
  let deletingEventId = $state<string | null>(null);
  let confirmingDeleteId = $state<string | null>(null);

  let teamMembers = $state<Record<string, TeamMemberWithEmail[]>>({});
  let loadingMembersMap = $state<Record<string, boolean>>({});

  let user = $derived($authStore.user);
  let isAdmin = $derived(user?.role === 'admin');
  let selectedTeam = $derived(allTeams.find(t => t.id === selectedTeamId) ?? null);

  let eventsByTeam = $derived(allTeams.reduce((acc, team) => {
    acc[team.id] = allEvents.filter(e => e.team_id === team.id);
    return acc;
  }, {} as Record<string, EventWithDetails[]>));

  let formData = $state({
    title: '',
    date: '',
    end_date: '',
    start_time: '',
    end_time: '',
    location_id: '',
    location: '',
    description: '',
    status: 'upcoming' as 'upcoming' | 'completed' | 'cancelled',
    related_event_type_id: '',
  });

  let saving = $state(false);
  let formError = $state('');

  async function loadTeams() {
    if (isAdmin) {
      const { data } = await supabase.from('teams').select('*').order('name');
      allTeams = data ?? [];
    } else {
      allTeams = user?.teams ?? [];
      if (allTeams.length > 0 && !selectedTeamId) {
        selectedTeamId = allTeams[0].id;
      }
    }
  }

  async function loadData() {
    loading = true;
    error = '';
    try {
      await loadTeams();
      const [locs, allTypes, evts] = await Promise.all([
        EventsService.getLocations(),
        EventsService.getEventTypes(),
        EventsService.getAllEvents(),
      ]);
      locations = locs;
      globalEventTypes = allTypes.filter(t => t.team_id === null);
      allEvents = evts.filter(e => e.team_id !== null);

      if (!isAdmin && selectedTeamId) {
        teamEventTypes = await EventsService.getTeamEventTypes(selectedTeamId);
        await loadMembersForTeam(selectedTeamId);
      } else if (isAdmin) {
        for (const team of allTeams) {
          await loadMembersForTeam(team.id);
        }
      }
    } catch (err) {
      error = toUserMessage(err, 'Failed to load data');
    } finally {
      loading = false;
    }
  }

  async function loadMembersForTeam(teamId: string) {
    loadingMembersMap = { ...loadingMembersMap, [teamId]: true };
    try {
      teamMembers = { ...teamMembers, [teamId]: await TeamService.getTeamMembers(teamId) };
    } catch (error) {
      console.warn('[teams] Could not load the team members.', error);
      teamMembers = { ...teamMembers, [teamId]: [] };
    } finally {
      loadingMembersMap = { ...loadingMembersMap, [teamId]: false };
    }
  }

  function requestRemoveConfirm(memberId: string) {
    confirmingRemoveId = memberId;
  }

  function cancelRemoveConfirm() {
    confirmingRemoveId = null;
  }

  async function confirmRemoveMember(member: TeamMemberWithEmail, team: Team) {
    confirmingRemoveId = null;
    removingMemberId = member.id;
    memberError = '';
    memberSuccess = '';
    try {
      await TeamService.removeTeamMember(member.id);
      memberSuccess = `${member.user_email} removed from ${team.name}`;
      await loadMembersForTeam(team.id);
    } catch (err) {
      memberError = toUserMessage(err, 'Failed to remove member');
    } finally {
      removingMemberId = null;
    }
  }

  function resetForm() {
    formData = {
      title: '',
      date: '',
      end_date: '',
      start_time: '',
      end_time: '',
      location_id: '',
      location: '',
      description: '',
      status: 'upcoming',
      related_event_type_id: '',
    };
    formError = '';
  }

  async function openCreateForm(teamId: string) {
    selectedTeamId = teamId;
    teamEventTypes = await EventsService.getTeamEventTypes(teamId);
    selectedEventTypeId = teamEventTypes[0]?.id ?? '';
    outsideType = null;
    editingEvent = null;
    resetForm();
    showForm = true;
  }

  async function openEditForm(event: EventWithDetails) {
    selectedTeamId = event.team_id ?? '';
    teamEventTypes = selectedTeamId ? await EventsService.getTeamEventTypes(selectedTeamId) : [];
    selectedEventTypeId = event.event_type_id ?? '';
    outsideType =
      event.event_type_id && !teamEventTypes.some((t) => t.id === event.event_type_id)
        ? { id: event.event_type_id, name: event.event_type?.name ?? 'Current type' }
        : null;
    editingEvent = event;
    formData = {
      title: event.title,
      date: event.date,
      end_date: event.end_date ?? '',
      start_time: event.start_time ?? '',
      end_time: event.end_time ?? '',
      location_id: event.location_id ?? '',
      location: event.location,
      description: event.description ?? '',
      status: event.status,
      related_event_type_id: event.related_event_type_id ?? '',
    };
    formError = '';
    showForm = true;
  }

  function handleLocationChange(change: { locationId: string; locationLabel: string }) {
    formData.location_id = change.locationId;
    formData.location = change.locationLabel;
  }

  function handleLocationsUpdated(updated: Location[]) {
    locations = updated;
  }

  async function handleSave() {
    if (!selectedTeamId) return;
    if (!formData.location_id) {
      formError = 'Please select a location';
      return;
    }
    formError = '';
    saving = true;
    try {
      const payload = {
        title: formData.title,
        date: formData.date,
        end_date: formData.end_date || undefined,
        start_time: formData.start_time || undefined,
        end_time: formData.end_time || undefined,
        location: formData.location,
        location_id: formData.location_id,
        description: formData.description || undefined,
        event_type_id: teamEventType?.id,
        related_event_type_id: formData.related_event_type_id || undefined,
        team_id: selectedTeamId,
        status: formData.status,
      };

      if (editingEvent) {
        await EventsService.updateEvent(editingEvent.id, payload);
        successMessage = 'Event updated successfully';
      } else {
        await EventsService.createEvent(payload);
        successMessage = 'Event created successfully';
      }
      showForm = false;
      const evts = await EventsService.getAllEvents();
      allEvents = evts.filter(e => e.team_id !== null);
    } catch (err) {
      formError = toUserMessage(err, 'Failed to save event');
    } finally {
      saving = false;
    }
  }

  function requestDeleteConfirm(eventId: string) {
    confirmingDeleteId = eventId;
  }

  function cancelDeleteConfirm() {
    confirmingDeleteId = null;
  }

  async function confirmDelete(event: EventWithDetails) {
    confirmingDeleteId = null;
    deletingEventId = event.id;
    error = '';
    successMessage = '';
    try {
      await EventsService.deleteEvent(event.id);
      successMessage = `"${event.title}" deleted`;
      const evts = await EventsService.getAllEvents();
      allEvents = evts.filter(e => e.team_id !== null);
    } catch (err) {
      error = toUserMessage(err, 'Failed to delete event');
    } finally {
      deletingEventId = null;
    }
  }

  onMount(() => {
    loadData();
  });
</script>

<div class="tm-container">
  <div class="tm-header">
    <div class="tm-header-left">
      <h1 class="tm-title">Team Manager</h1>
      {#if !isAdmin && selectedTeam}
        <span class="team-badge">{selectedTeam.name}</span>
      {/if}
    </div>
  </div>

  <div class="tm-content">
    {#if error}
      <Alert type="danger" message={error} />
    {/if}
    {#if memberError}
      <Alert type="danger" message={memberError} />
    {/if}
    {#if successMessage && !showForm}
      <Alert type="success" message={successMessage} />
    {/if}
    {#if memberSuccess && !showForm}
      <Alert type="success" message={memberSuccess} />
    {/if}

    {#if !showForm}
      {#if loading}
        <div class="loading-wrap"><LoadingSpinner size="lg" /></div>
      {:else if allTeams.length === 0}
        <p class="empty-state">No teams found.</p>
      {:else}
        <Card padding="none" shadow="md">
          <details class="collapsible-section">
            <summary class="collapsible-header">
              <span class="collapsible-title">Import Events from File</span>
              <svg
                class="collapsible-chevron"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </summary>
            <div class="collapsible-body">
              <DocumentUpload
                isAdmin={isAdmin}
                teams={allTeams}
                fixedTeamId={isAdmin ? null : (allTeams.length > 0 ? allTeams[0].id : null)}
              />
            </div>
          </details>
        </Card>

        {#each allTeams as team (team.id)}
          {@const teamEvts = eventsByTeam[team.id] ?? []}
          {@const teamMbrs = teamMembers[team.id] ?? []}

          <div class="team-group">
            <details class="team-details">
              <summary class="team-summary">
                <div class="team-summary-left">
                  <svg class="team-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span class="team-name">{team.name}</span>
                  <span class="event-count">{teamEvts.length} event{teamEvts.length !== 1 ? 's' : ''}</span>
                </div>
              </summary>

              <div class="team-group-body">
                {#if teamEvts.length === 0}
                  <p class="empty-state-inline">No events yet for this team.</p>
                {:else}
                  <div class="events-list">
                    {#each teamEvts as event (event.id)}
                      <div class="event-row">
                        <div class="event-info">
                          <span class="event-title">{event.title}</span>
                          <span class="event-meta">{formatDate(event.date)} &middot; {event.location}</span>
                        </div>
                        <div class="event-actions">
                          <Button variant="secondary" size="sm" onclick={() => openEditForm(event)}>Edit</Button>
                          {#if confirmingDeleteId === event.id}
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={deletingEventId === event.id}
                              onclick={() => confirmDelete(event)}
                            >
                              {deletingEventId === event.id ? '...' : 'Confirm?'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={deletingEventId === event.id}
                              onclick={cancelDeleteConfirm}
                            >
                              Cancel
                            </Button>
                          {:else}
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={deletingEventId !== null}
                              onclick={() => requestDeleteConfirm(event.id)}
                            >
                              Delete
                            </Button>
                          {/if}
                        </div>
                      </div>
                    {/each}
                  </div>
                {/if}

                <details class="members-details">
                  <summary class="members-summary">
                    <svg class="members-chevron" width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M2.5 3.75L5 6.25l2.5-2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    Members
                    <span class="member-pill">{teamMbrs.length}</span>
                  </summary>

                  <div class="members-section">
                    {#if loadingMembersMap[team.id]}
                      <div class="loading-wrap-sm"><LoadingSpinner size="sm" /></div>
                    {:else if teamMbrs.length === 0}
                      <p class="empty-state-inline">No members yet. An admin can assign users to this team.</p>
                    {:else}
                      <div class="members-list">
                        {#each teamMbrs as member (member.id)}
                          <div class="member-row">
                            <div class="member-info">
                              <span class="member-email">{member.user_email}</span>
                              <span class="member-since">Member since {formatDate(member.created_at)}</span>
                            </div>
                            <div class="member-actions">
                              {#if confirmingRemoveId === member.id}
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={removingMemberId === member.id}
                                  onclick={() => confirmRemoveMember(member, team)}
                                >
                                  {removingMemberId === member.id ? '...' : 'Confirm?'}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={removingMemberId === member.id}
                                  onclick={cancelRemoveConfirm}
                                >
                                  Cancel
                                </Button>
                              {:else}
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={removingMemberId !== null}
                                  onclick={() => requestRemoveConfirm(member.id)}
                                >
                                  Remove
                                </Button>
                              {/if}
                            </div>
                          </div>
                        {/each}
                      </div>
                    {/if}
                  </div>
                </details>
              </div>
            </details>
            <!-- Outside the summary: interactive elements must not be nested in it -->
            <div class="team-summary-action">
              <Button variant="primary" size="sm" onclick={() => openCreateForm(team.id)}>
                + Add Event
              </Button>
            </div>
          </div>
        {/each}
      {/if}

      {#if isAdmin}
        <div class="admin-card">
          <details class="admin-details">
            <summary class="admin-summary">
              <span class="admin-section-title">Team Members</span>
              <svg
                class="admin-chevron"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </summary>
            <div class="admin-section-body">
              <TeamMemberManager />
            </div>
          </details>
        </div>
      {/if}
    {:else}
      <Card padding="lg" shadow="md">
        <div class="section-header">
          <div class="form-header-left">
            <h2 class="section-title">{editingEvent ? 'Edit Event' : 'New Event'}</h2>
            {#if selectedTeam}
              <span class="team-badge">{selectedTeam.name}</span>
            {/if}
          </div>
          {#if teamEventType && teamEventTypes.length === 1}
            <EventTypeBadge name={teamEventType.name} color={teamEventType.color_code} />
          {/if}
        </div>

        {#if formError}
          <Alert type="danger" message={formError} />
        {/if}

        <form onsubmit={(e) => { e.preventDefault(); handleSave(); }} class="event-form">
          <div class="form-row">
            <Input label="Title" bind:value={formData.title} required placeholder="Event title" />
          </div>
          <div class="form-row cols">
            <Input label="Date" type="date" bind:value={formData.date} required />
            <Input label="End Date" type="date" bind:value={formData.end_date} />
          </div>
          <div class="form-row cols">
            <Input label="Start Time" type="time" bind:value={formData.start_time} />
            <Input label="End Time" type="time" bind:value={formData.end_time} />
          </div>

          <div class="form-row">
            <LocationPicker
              {locations}
              selectedLocationId={formData.location_id}
              selectedLocationLabel={formData.location}
              required
              onchange={handleLocationChange}
              onlocationsupdated={handleLocationsUpdated}
            />
          </div>

          {#if teamEventTypes.length > 1 || (outsideType && teamEventTypes.length > 0)}
            <div class="form-row">
              <Select
                label="Event type"
                bind:value={selectedEventTypeId}
                options={[
                  ...(outsideType ? [{ value: outsideType.id, label: `${outsideType.name} (current)` }] : []),
                  ...teamEventTypes.map(t => ({ value: t.id, label: t.name })),
                ]}
              />
            </div>
          {/if}

          <div class="form-row cols">
            <Select
              label="Status"
              bind:value={formData.status}
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'completed', label: 'Completed' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
            <Select
              label="For event type"
              bind:value={formData.related_event_type_id}
              placeholder="None"
              options={globalEventTypes.map(t => ({ value: t.id, label: t.name }))}
            />
          </div>

          <div class="form-row">
            <label class="field-label" for="tm-description">Description</label>
            <textarea
              id="tm-description"
              bind:value={formData.description}
              rows="3"
              placeholder="Optional description"
            ></textarea>
          </div>

          <div class="form-actions">
            <Button type="button" variant="ghost" onclick={() => { showForm = false; resetForm(); }} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
            </Button>
          </div>
        </form>
      </Card>
    {/if}
  </div>
</div>

<style>
  .tm-container {
    background-color: var(--color-bg-secondary);
    min-height: 100vh;
    padding: var(--spacing-2xl) var(--spacing-md);
  }

  .tm-header {
    align-items: center;
    display: flex;
    justify-content: space-between;
    margin: 0 auto var(--spacing-xl);
    max-width: 860px;
  }

  .tm-header-left {
    align-items: center;
    display: flex;
    gap: var(--spacing-md);
  }

  .tm-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-bold);
    margin: 0;
  }

  .team-badge {
    background: var(--color-primary-100);
    border: 1px solid var(--color-primary-200);
    border-radius: 20px;
    color: var(--color-primary-700);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    padding: var(--spacing-xs) var(--spacing-sm-plus);
  }

  .tm-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    margin: 0 auto;
    max-width: 860px;
  }

  .loading-wrap {
    display: flex;
    justify-content: center;
    padding: var(--spacing-2xl) 0;
  }

  .loading-wrap-sm {
    display: flex;
    justify-content: center;
    padding: var(--spacing-md) 0;
  }

  .empty-state {
    color: var(--color-text-muted);
    font-size: var(--font-size-base);
    margin: 0;
    padding: var(--spacing-2xl) 0;
    text-align: center;
  }

  .empty-state-inline {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    margin: 0;
    padding: var(--spacing-sm) 0 var(--spacing-xs);
  }

  /* Team group */
  .team-group {
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg, 12px);
    overflow: hidden;
    position: relative;
  }

  .team-details {
    display: flex;
    flex-direction: column;
  }

  .team-details > summary {
    list-style: none;
  }

  .team-details > summary::-webkit-details-marker {
    display: none;
  }

  .team-summary {
    align-items: center;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    min-block-size: calc(var(--touch-target-min) + var(--spacing-md));
    padding: var(--spacing-md) calc(var(--spacing-3xl) * 2.5) var(--spacing-md) var(--spacing-lg);
    transition: background 0.15s ease;
    user-select: none;
  }

  .team-summary:hover {
    background: var(--color-bg-secondary);
  }

  .team-summary-left {
    align-items: center;
    display: flex;
    flex: 1;
    gap: var(--spacing-sm);
    min-width: 0;
  }

  .team-summary-action {
    inset-block-start: var(--spacing-sm);
    inset-inline-end: var(--spacing-lg);
    position: absolute;
  }

  .team-chevron {
    color: var(--color-text-muted);
    flex-shrink: 0;
    transition: transform 0.2s ease;
  }

  .team-details[open] > .team-summary .team-chevron {
    transform: rotate(180deg);
  }

  .team-name {
    color: var(--color-text-primary);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
  }

  .event-count {
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: 20px;
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    padding: var(--spacing-xxs) var(--spacing-sm);
    white-space: nowrap;
  }

  .team-group-body {
    border-top: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
    padding: var(--spacing-md) var(--spacing-lg) var(--spacing-lg);
  }

  /* Events */
  .events-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .event-row {
    align-items: center;
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md, 8px);
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
    padding: var(--spacing-sm) var(--spacing-md);
  }

  .event-info {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
    min-width: 0;
  }

  .event-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .event-meta {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }

  .event-actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--spacing-xs);
  }

  /* Members details */
  .members-details {
    margin-top: var(--spacing-xs);
  }

  .members-details > summary {
    list-style: none;
  }

  .members-details > summary::-webkit-details-marker {
    display: none;
  }

  .members-summary {
    align-items: center;
    color: var(--color-text-secondary);
    cursor: pointer;
    display: flex;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    gap: var(--spacing-xs);
    padding: var(--spacing-xs) 0;
    transition: color 0.15s;
    user-select: none;
    width: fit-content;
  }

  .members-summary:hover {
    color: var(--color-text-primary);
  }

  .members-chevron {
    color: currentcolor;
    flex-shrink: 0;
    transition: transform 0.2s ease;
  }

  .members-details[open] > .members-summary .members-chevron {
    transform: rotate(180deg);
  }

  .member-pill {
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: 20px;
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    padding: var(--spacing-xxs) var(--spacing-sm);
  }

  .members-section {
    padding-top: var(--spacing-xs);
  }

  .members-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .member-row {
    align-items: center;
    background: var(--color-bg-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md, 8px);
    display: flex;
    gap: var(--spacing-md);
    justify-content: space-between;
    padding: var(--spacing-xs) var(--spacing-md);
  }

  .member-info {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xxs);
    min-width: 0;
  }

  .member-email {
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .member-since {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }

  /* Admin section */
  .admin-card {
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg, 12px);
    overflow: hidden;
  }

  .admin-details {
    display: flex;
    flex-direction: column;
  }

  .admin-details > summary {
    list-style: none;
  }

  .admin-details > summary::-webkit-details-marker {
    display: none;
  }

  .admin-summary {
    align-items: center;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    padding: var(--spacing-md) var(--spacing-lg);
    transition: background-color 0.15s ease;
    user-select: none;
  }

  .admin-summary:hover {
    background: var(--color-bg-secondary);
  }

  .admin-section-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
  }

  .admin-chevron {
    color: var(--color-text-secondary);
    flex-shrink: 0;
    transition: transform 0.2s ease;
  }

  .admin-details[open] > .admin-summary .admin-chevron {
    transform: rotate(180deg);
  }

  .admin-section-body {
    border-top: 1px solid var(--color-border);
    padding: var(--spacing-lg);
  }

  /* Form */
  .section-header {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-sm);
    justify-content: space-between;
    margin-bottom: var(--spacing-lg);
  }

  .form-header-left {
    align-items: center;
    display: flex;
    gap: var(--spacing-sm);
  }

  .section-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    margin: 0;
  }

  .event-form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .form-row {
    display: flex;
    flex-direction: column;
  }

  .cols {
    display: grid;
    gap: var(--spacing-md);
    grid-template-columns: 1fr 1fr;
  }

  .field-label {
    color: var(--color-text-secondary);
    display: block;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    margin-bottom: var(--spacing-xs);
  }

  textarea {
    background: var(--color-bg-primary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm, 4px);
    box-sizing: border-box;
    color: var(--color-text-primary);
    font-family: inherit;
    font-size: var(--font-size-sm);
    padding: var(--spacing-sm) var(--spacing-sm-plus);
    resize: vertical;
    width: 100%;
  }

  textarea:focus {
    border-color: var(--color-primary);
    outline: none;
  }

  .form-actions {
    display: flex;
    gap: var(--spacing-sm);
    justify-content: flex-end;
    margin-top: var(--spacing-sm);
  }

  @media (max-width: 600px) {
    .cols {
      grid-template-columns: 1fr;
    }

    .team-summary {
      padding-block-end: calc(var(--touch-target-min) + var(--spacing-md) + var(--spacing-sm));
      padding-inline-end: var(--spacing-lg);
    }

    .team-summary-action {
      inset-block-start: calc(var(--spacing-md) + var(--touch-target-min));
      inset-inline: var(--spacing-lg);
    }

    .team-summary-action :global(.button) {
      inline-size: 100%;
    }

    .event-row {
      align-items: flex-start;
      flex-direction: column;
    }

    .event-actions {
      justify-content: flex-end;
      width: 100%;
    }

    .member-row {
      align-items: flex-start;
      flex-direction: column;
    }
  }

  .collapsible-section {
    display: flex;
    flex-direction: column;
  }

  .collapsible-section > summary {
    list-style: none;
  }

  .collapsible-section > summary::-webkit-details-marker {
    display: none;
  }

  .collapsible-header {
    align-items: center;
    border-radius: var(--border-radius-md);
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    padding: var(--spacing-lg);
    transition: background-color 0.15s ease;
    user-select: none;
    width: 100%;
  }

  .collapsible-header:hover {
    background: var(--color-bg-secondary);
  }

  .collapsible-title {
    color: var(--color-text-primary);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
  }

  .collapsible-chevron {
    color: var(--color-text-secondary);
    flex-shrink: 0;
    transition: transform 0.2s ease;
  }

  details[open] .collapsible-chevron {
    transform: rotate(180deg);
  }

  .collapsible-body {
    border-top: 1px solid var(--color-border);
    padding: 0 var(--spacing-lg) var(--spacing-lg);
  }
</style>
