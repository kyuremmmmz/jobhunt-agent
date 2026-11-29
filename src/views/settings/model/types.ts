export type SettingsErrors = Partial<Record<'fullName' | 'minSalary' | 'arrangements', string>>;

export type SaveState = 'idle' | 'saved' | 'invalid';

export type ResumeState = 'idle' | 'uploading' | 'invalid' | 'failed';
