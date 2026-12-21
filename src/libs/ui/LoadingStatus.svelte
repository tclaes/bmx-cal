<script lang="ts">
  /**
   * The one screen reader announcement for a region that shows skeletons. It stays on the page
   * (empty when idle) because a live region only announces changes, not text it is created with.
   */
  interface Props {
    loading: boolean;
    /** Translated text, e.g. "Loading...". */
    label: string;
  }

  let { loading, label }: Props = $props();
</script>

<p class="loading-status" role="status">{loading ? label : ''}</p>

<style>
  .loading-status {
    block-size: 1px;
    clip-path: inset(50%);
    inline-size: 1px;
    margin: 0;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
  }
</style>
