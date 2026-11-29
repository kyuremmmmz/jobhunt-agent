type FileLike = {
  name: string;
  type: string;
};

const TYPE_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const UNKNOWN_TYPE = 'application/octet-stream';

/** Some browsers report no type for Word files; fall back to the extension so real resumes aren't rejected. */
export function resumeContentType(file: FileLike): string {
  if (file.type) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return TYPE_BY_EXTENSION[extension] ?? UNKNOWN_TYPE;
}
