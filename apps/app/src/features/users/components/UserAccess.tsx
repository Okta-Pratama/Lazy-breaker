import type { ManagedUserDetail } from '@lazy-breaker/core';
import { Button, ListRow, Section, Switch } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessSheet, type AccessAction } from './AccessSheet';

/** Admin atau bukan, dan boleh masuk atau tidak. Keduanya ditanyakan dulu. */
export function UserAccess({ user }: { user: ManagedUserDetail }) {
  const { t } = useTranslation();
  const [action, setAction] = useState<AccessAction | null>(null);
  return (
    <Section id="user-access" title={t('users.access.title')}>
      <ul className="divide-y border-y">
        <ListRow
          align="center"
          title={t('users.access.admin')}
          note={t(
            user.onlyAdmin
              ? 'users.access.onlyAdmin'
              : user.disabled
                ? 'users.access.blockedAdmin'
                : 'users.access.adminNote',
          )}
          control={
            <Switch
              aria-label={t('users.access.admin')}
              checked={user.admin}
              disabled={user.onlyAdmin || user.disabled}
              onCheckedChange={(on) => setAction(on ? 'grant' : 'revoke')}
            />
          }
        />
        {user.disabled ? (
          <ListRow
            align="center"
            title={t('users.disabledTag')}
            note={t('users.access.enableNote')}
            trailing={
              <Button variant="outline" onClick={() => setAction('enable')}>
                {t('users.access.enable')}
              </Button>
            }
          />
        ) : (
          <ListRow
            align="center"
            title={t('users.access.disable')}
            note={t(user.admin ? 'users.access.disableAdmin' : 'users.access.disableNote')}
            trailing={
              <Button
                variant="outline"
                className="border-destructive/40 text-destructive"
                disabled={user.admin}
                onClick={() => setAction('disable')}
              >
                {t('users.ask.disable.confirm')}
              </Button>
            }
          />
        )}
      </ul>
      <AccessSheet user={user} action={action} onClose={() => setAction(null)} />
    </Section>
  );
}
