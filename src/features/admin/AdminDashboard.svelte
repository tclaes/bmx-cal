<script lang="ts">
  import { onMount } from 'svelte';
  import { toUserMessage, formatDate } from '@shared/utils';
  import { Card, Button, LoadingSpinner, Alert, EventTypeBadge } from '@ui';
  import { authStore } from '@core/stores';
  import { EventsService } from '@core/services';
  import { supabase } from '@data';
  import { groupEventsByYear, getDefaultOpenYears } from './event-grouping';
  import type { EventWithType, Team } from '@types';
  import { DocumentUpload } from '@shared';
  import BugReportsPanel from './BugReportsPanel.svelte';
  import FeatureFlagsPanel from './FeatureFlagsPanel.svelte';
  import EventTypesPanel from './EventTypesPanel.svelte';
  import TeamMemberManager from '@features/team-manager/TeamMemberManager.svelte';

  let events = $state<EventWithType[]>([]);
  let loading = $state(false);
  let error = $state('');
  let deleteError = $state('');
  let deleteSuccess = $state('');
  let deletingEventId = $state<string | null>(null);
  let confirmingDeleteId = $state<string | null>(null);
  let allTeams = $state<Team[]>([]);

  const currentYear = new Date().getFullYear();

  let eventsByYear = $derived(groupEventsByYear(events));

  async function loadEvents() {
    loading = true;
    error = '';
    try {
      events = await EventsService.getUpcomingEvents();
      const { data: teams } = await supabase.from('teams').select('*').order('name');
      allTeams = teams ?? [];
    } catch (err) {
      error = toUserMessage(err, 'Failed to load events');
    } finally {
      loading = false;
    }
  }

  function requestDeleteConfirm(eventId: string) {
    confirmingDeleteId = eventId;
  }

  function cancelDeleteConfirm() {
    confirmingDeleteId = null;
  }

  async function confirmDeleteEvent(eventId: string, eventTitle: string) {
    confirmingDeleteId = null;
    deleteError = '';
    deleteSuccess = '';
    deletingEventId = eventId;

    try {
      await EventsService.deleteEvent(eventId);
      deleteSuccess = `Event "${eventTitle}" has been deleted successfully.`;
      await loadEvents();
    } catch (err) {
      deleteError = toUserMessage(err, 'Failed to delete event');
    } finally {
      deletingEventId = null;
    }
  }

  function isCurrentOrFutureYear(year: number): boolean {
    return year >= currentYear;
  }

  onMount(() => {
    loadEvents();
  });
</script>

<div class="admin-dashboard">
  <div class="dashboard-header">
    <div class="header-content">
      <h1 class="dashboard-title">Admin Dashboard</h1>
      {#if $authStore.user}
        <p class="user-info">Logged in as {$authStore.user.email}</p>
      {/if}
    </div>
  </div>

  <div class="dashboard-content">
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
          <DocumentUpload isAdmin={true} teams={allTeams} />
        </div>
      </details>
    </Card>

    <Card padding="none" shadow="md">
      <details class="collapsible-section">
        <summary class="collapsible-header">
          <span class="collapsible-title">Team Management</span>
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
          <TeamMemberManager />
        </div>
      </details>
    </Card>

    <Card padding="none" shadow="md">
      <details class="collapsible-section">
        <summary class="collapsible-header">
          <span class="collapsible-title">Bug Reports</span>
          <svg class="collapsible-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </summary>
        <div class="collapsible-body">
          <BugReportsPanel />
        </div>
      </details>
    </Card>

    <Card padding="none" shadow="md">
      <details class="collapsible-section">
        <summary class="collapsible-header">
          <span class="collapsible-title">Event types</span>
          <svg class="collapsible-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </summary>
        <div class="collapsible-body">
          <EventTypesPanel />
        </div>
      </details>
    </Card>

    <Card padding="none" shadow="md">
      <details class="collapsible-section">
        <summary class="collapsible-header">
          <span class="collapsible-title">Feature flags</span>
          <svg class="collapsible-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </summary>
        <div class="collapsible-body">
          <FeatureFlagsPanel />
        </div>
      </details>
    </Card>

    <Card padding="lg" shadow="md">
      <div class="events-section">
        <h2 class="section-title">Event Management</h2>

        {#if deleteSuccess}
          <Alert type="success" message={deleteSuccess} />
        {/if}

        {#if deleteError}
          <Alert type="danger" message={deleteError} />
        {/if}

        {#if loading}
          <div class="loading-container">
            <LoadingSpinner size="lg" />
          </div>
        {:else if error}
          <Alert type="danger" message={error} />
        {:else if events.length === 0}
          <p class="no-events">No upcoming events found.</p>
        {:else}
          <div class="years-list">
            {#each [...eventsByYear.entries()] as [year, yearEvents] (year)}
              <div class="year-group">
                <details open={isCurrentOrFutureYear(year)}>
                  <summary class="year-toggle">
                    <span class="year-label">{year}</span>
                    <span class="year-count">{yearEvents.length} event{yearEvents.length !== 1 ? 's' : ''}</span>
                    <svg
                      class="year-chevron"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  </summary>
                  <div class="events-list">
                    {#each yearEvents as event (event.id)}
                      <div class="event-item">
                        <div class="event-info">
                          <div class="event-header">
                            <h3 class="event-title">{event.title}</h3>
                            {#if event.event_type}
                              <EventTypeBadge name={event.event_type.name} color={event.event_type.color_code} />
                            {/if}
                          </div>
                          <div class="event-details">
                            <span class="event-date">{formatDate(event.date)}</span>
                            <span class="event-location">{event.location}</span>
                          </div>
                          {#if event.description}
                            <p class="event-description">{event.description}</p>
                          {/if}
                        </div>
                        <div class="event-actions">
                          {#if confirmingDeleteId === event.id}
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={deletingEventId === event.id}
                              onclick={() => confirmDeleteEvent(event.id, event.title)}
                            >
                              {deletingEventId === event.id ? 'Deleting...' : 'Confirm?'}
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
                </details>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </Card>
  </div>
</div>

<style>
  .admin-dashboard {
    min-height: 100vh;
    padding: var(--spacing-xl) var(--spacing-md);
    max-width: 1200px;
    margin: 0 auto;
  }

  .dashboard-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: var(--spacing-xl);
    padding-bottom: var(--spacing-lg);
    border-bottom: 1px solid var(--color-border);
  }

  .header-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .dashboard-title {
    font-size: var(--font-size-4xl);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .user-info {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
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
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--spacing-lg);
    cursor: pointer;
    transition: background-color 0.15s ease;
    border-radius: var(--border-radius-md);
    user-select: none;
  }

  .collapsible-header:hover {
    background: var(--color-surface-secondary);
  }

  .collapsible-title {
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }

  .collapsible-chevron {
    color: var(--color-text-secondary);
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }

  details[open] .collapsible-chevron {
    transform: rotate(180deg);
  }

  .collapsible-body {
    padding: 0 var(--spacing-lg) var(--spacing-lg);
    border-top: 1px solid var(--color-border);
  }

  .dashboard-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xl);
  }

  .events-section {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
  }

  .section-title {
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .loading-container {
    display: flex;
    justify-content: center;
    padding: var(--spacing-xl);
  }

  .no-events {
    text-align: center;
    color: var(--color-text-secondary);
    padding: var(--spacing-xl);
    margin: 0;
  }

  .years-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .year-group {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    overflow: hidden;
  }

  .year-group details > summary {
    list-style: none;
  }

  .year-group details > summary::-webkit-details-marker {
    display: none;
  }

  .year-toggle {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    padding: var(--spacing-md) var(--spacing-lg);
    background: var(--color-surface-secondary);
    cursor: pointer;
    transition: background-color 0.15s ease;
    user-select: none;
  }

  .year-toggle:hover {
    background: var(--color-surface-hover);
  }

  .year-label {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    flex: 1;
  }

  .year-count {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .year-chevron {
    color: var(--color-text-secondary);
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }

  .year-group details[open] .year-chevron {
    transform: rotate(180deg);
  }

  .events-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-md);
  }

  .event-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--spacing-md);
    padding: var(--spacing-md);
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-md);
    transition: border-color 0.2s ease;
  }

  .event-item:hover {
    border-color: var(--color-border-hover);
  }

  .event-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
  }

  .event-header {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    flex-wrap: wrap;
  }

  .event-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    margin: 0;
  }

  .event-details {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
    flex-wrap: wrap;
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  .event-date,
  .event-location {
    display: flex;
    align-items: center;
  }

  .event-description {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin: 0;
    line-height: 1.5;
  }

  .event-actions {
    display: flex;
    align-items: flex-start;
    gap: var(--spacing-sm);
  }

  @media (max-width: 768px) {
    .dashboard-header {
      flex-direction: column;
      gap: var(--spacing-md);
    }

    .dashboard-title {
      font-size: var(--font-size-3xl);
    }

    .event-item {
      flex-direction: column;
    }

    .event-actions {
      width: 100%;
    }

    .event-actions :global(button) {
      width: 100%;
    }
  }
</style>
