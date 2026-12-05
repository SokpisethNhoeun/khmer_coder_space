import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/client/format';
import { cn } from '@/lib/utils';

type Props = { name: string; email?: string; showInfo?: boolean; className?: string };

/** Initials avatar + optional name/email lines (staff user menu). */
export function UserAvatarProfile({ name, email, showInfo = false, className }: Props) {
  return (
    <>
      <Avatar className={cn('size-8 rounded-lg', className)}>
        <AvatarFallback className='rounded-lg text-xs'>{initials(name || 'U')}</AvatarFallback>
      </Avatar>
      {showInfo && (
        <div className='grid min-w-0 flex-1 text-left text-sm leading-tight'>
          <span className='truncate font-semibold'>{name}</span>
          {email ? <span className='text-muted-foreground truncate text-xs'>{email}</span> : null}
        </div>
      )}
    </>
  );
}
