<script lang="ts">
  interface Props {
    accept?: string;
    label?: string;
    disabled?: boolean;
    onfileselected?: (file: File) => void;
  }

  let { accept = '', label = 'Choose File', disabled = false, onfileselected }: Props = $props();

  let isDragging = $state(false);

  function handleFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      onfileselected?.(input.files[0]);
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging = false;

    if (disabled) return;

    const files = event.dataTransfer?.files;
    if (files && files[0]) {
      onfileselected?.(files[0]);
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    if (!disabled) {
      isDragging = true;
    }
  }

  function handleDragLeave() {
    isDragging = false;
  }
</script>

<label
  class="file-upload"
  class:dragging={isDragging}
  class:disabled
  ondrop={handleDrop}
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
>
  <input
    type="file"
    {accept}
    {disabled}
    onchange={handleFileSelect}
    class="file-input"
  />
  <div class="upload-content">
    <svg class="upload-icon" xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
      <polyline points="17 8 12 3 7 8"></polyline>
      <line x1="12" y1="3" x2="12" y2="15"></line>
    </svg>
    <p class="upload-text">{label}</p>
    <p class="upload-hint">Click or drag and drop to upload</p>
  </div>
</label>

<style>
  .file-upload {
    border: 2px dashed var(--color-border);
    border-radius: var(--border-radius-lg);
    cursor: pointer;
    display: block;
    padding: var(--spacing-xl);
    text-align: center;
    transition: all var(--transition-base);
  }

  .file-upload:hover:not(.disabled) {
    background-color: var(--color-bg-secondary);
    border-color: var(--color-primary);
  }

  .file-upload:focus-within {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .file-upload.dragging {
    background-color: var(--color-primary-light);
    border-color: var(--color-primary);
  }

  .file-upload.disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .file-input {
    clip-path: inset(50%);
    height: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }

  .upload-content {
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .upload-icon {
    color: var(--color-primary);
  }

  .upload-text {
    color: var(--color-text-primary);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-medium);
  }

  .upload-hint {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }
</style>
