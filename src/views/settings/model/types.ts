export type SettingsErrors = Partial<Record<'fullName' | 'minSalary' | 'arrangements', string>>;

export type SaveState = 'idle' | 'saving' | 'saved' | 'invalid' | 'failed';

export type ResumeState = 'idle' | 'uploading' | 'removing' | 'invalid' | 'failed' | 'removeFailed';
