
"use client";

import React from 'react';
import { SidebarTrigger } from './ui/sidebar';
import { useAuth } from '@/context/auth-context';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { LogOut, User, LogIn } from 'lucide-react';

export default function Header({ isMobile }: { isMobile: boolean }) {
  const { user, signInWithGoogle, signOut } = useAuth();
  
  return (
    <header className="bg-muted p-3 border-b">
      <div className="flex items-center justify-between relative">
        <div className="absolute left-0 flex items-center">
           {isMobile && <SidebarTrigger />}
        </div>
        <div className="w-full text-center md:text-center">
          <h1 className="text-lg font-bold text-left md:text-center ml-12 md:ml-0">ຍິນດີຕ້ອນຮັບສູ່ລະບົບແຈ້ງວາລະປະຊຸມ</h1>
        </div>
        <div className="absolute right-0 flex items-center">
          {isMobile && (
            user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                     <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'User'} />
                          <AvatarFallback>{user.displayName ? user.displayName.charAt(0) : <User />}</AvatarFallback>
                        </Avatar>
                     </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                     <DropdownMenuItem onClick={signOut}>
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Log out</span>
                     </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            ) : (
               <Button onClick={signInWithGoogle} variant="ghost" size="icon">
                <LogIn />
              </Button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
