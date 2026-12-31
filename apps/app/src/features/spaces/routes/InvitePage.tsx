import { Button } from '@lazy-breaker/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { SailboatPicture } from '@/shared/pictures/SailboatPicture';
import { TokenInvite } from '../components/TokenInvite';
import { savePendingInvite } from '../lib/pending-invite';

/**
 * `/invite/:token` (11-fitur-tim §3.2). Berada di luar pelindung login: bila belum masuk, token
 * disimpan dan halaman ini dibuka lagi setelah masuk & onboarding.
 */
export function Component() {
  const { t } = useTranslation();
  const { token = '' } = useParams();
  const { session } = useData();

  useEffect(() => {
    if (session === null) savePendingInvite(token);
  }, [session, token]);

  return (
    <div className={`${PAGE_CLASS} max-w-2xl`}>
      <PageHeader picture={<SailboatPicture />} title={t('spaces.accept.title')} />
      <div className="mt-5">
        {session === undefined ? null : session === null ? (
          <div className="flex flex-col items-start gap-3">
            <p>{t('spaces.accept.signIn')}</p>
            <Button asChild>
              <Link to="/auth/sign-in">{t('spaces.accept.signInAction')}</Link>
            </Button>
          </div>
        ) : (
          <TokenInvite token={token} />
        )}
      </div>
    </div>
  );
}
