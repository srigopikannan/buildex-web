import JSZip from 'jszip';
import {
  buildDesignSystemFolderName,
  buildStructuredDesignSystemFiles,
  validateDesignSystemPackage
} from '../../shared/design-system-export';
import type { BuildexProjectConfig } from '../types/buildex';

export interface ClientZipExportResult {
  blob: Blob;
  blobUrl: string;
  filename: string;
  fileCount: number;
  byteLength: number;
  jsonValidated: number;
}

/**
 * Generates and validates the structured BUILDEX-DESIGN-SYSTEM/ ZIP archive
 * directly in the browser using JSZip. Design system only — NO full website source code.
 */
export async function generateStructuredDesignSystemZip(
  config: BuildexProjectConfig,
  onProgress?: (pct: number, detail: string) => void
): Promise<ClientZipExportResult> {
  onProgress?.(12, 'Building structured design-system files...');
  const files = buildStructuredDesignSystemFiles(config);

  onProgress?.(32, 'Validating JSON schemas and required tokens...');
  const validation = validateDesignSystemPackage(files);
  if (!validation.valid) {
    throw new Error(`Design System validation failed: ${validation.errors.join('; ')}`);
  }

  onProgress?.(55, 'Packaging BUILDEX-DESIGN-SYSTEM/ archive...');
  const zip = new JSZip();
  const rootFolder = zip.folder('BUILDEX-DESIGN-SYSTEM');
  if (!rootFolder) throw new Error('Failed to initialize ZIP folder.');

  for (const [relativePath, content] of Object.entries(files)) {
    rootFolder.file(relativePath, content);
  }

  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (metadata) => {
      const pct = Math.min(98, 55 + Math.round(metadata.percent * 0.43));
      onProgress?.(pct, `Compressing design system (${Math.round(metadata.percent)}%)...`);
    }
  );

  const folderName = buildDesignSystemFolderName(config.specification.websiteName);
  const filename = `${folderName}.zip`;
  const blobUrl = URL.createObjectURL(blob);

  onProgress?.(100, `Ready: ${Object.keys(files).length} files (${validation.jsonChecked} JSON validated).`);

  return {
    blob,
    blobUrl,
    filename,
    fileCount: Object.keys(files).length,
    byteLength: blob.size,
    jsonValidated: validation.jsonChecked
  };
}
