'use client';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLogout } from '@/components/layout/use-logout';

export function LogoutButton() {
  const { logout, pending } = useLogout();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className='text-muted-foreground hover:text-foreground'
            aria-label='Log out'
            disabled={pending}
            onClick={() => void logout()}
          />
        }
      >
        <LogOut />
      </TooltipTrigger>
      <TooltipContent>Log out</TooltipContent>
    </Tooltip>
  );
}
