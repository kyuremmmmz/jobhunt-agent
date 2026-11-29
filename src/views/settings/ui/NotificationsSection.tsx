import { Switch } from '@/components/ui/switch';
import { Panel } from '@/shared/ui';
import { NOTIFICATION_OPTIONS } from '../config/settingsOptions';
import type { SettingsFormState } from '../hooks/useSettingsForm';

export function NotificationsSection({ form }: { form: SettingsFormState }) {
  return (
    <Panel title="Notifications">
      <ul className="divide-y">
        {NOTIFICATION_OPTIONS.map(({ key, label, description }) => {
          const id = `settings-notify-${key}`;
          return (
            <li key={key} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <label htmlFor={id} className="text-sm font-medium">
                  {label}
                </label>
                <p id={`${id}-description`} className="text-xs text-muted-foreground">
                  {description}
                </p>
              </div>
              <Switch
                id={id}
                checked={form.values.notifications[key]}
                onCheckedChange={(checked) => form.setNotification(key, checked)}
                aria-describedby={`${id}-description`}
              />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
