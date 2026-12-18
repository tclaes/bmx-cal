<script lang="ts">
  import PageMeta from '@layout/PageMeta.svelte';
  import CalendarView from '@features/calendar/CalendarView.svelte';

  let { data } = $props();
</script>

<PageMeta path="/" />

<CalendarView built={data} />
