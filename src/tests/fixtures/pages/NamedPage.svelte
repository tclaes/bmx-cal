<script lang="ts">
  interface Props {
    name?: string;
  }

  let { name = "A" }: Props = $props();
</script>

<h1>Page {name}</h1>
