
"use client";

import React from 'react';
import Link from 'next/link';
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
      <div className="grid grid-cols-[auto_1fr_auto] items-center">
        <div className="flex items-center gap-2">
           {isMobile && <SidebarTrigger />}
            {isMobile && (
              <Link href="https://community.cselao.la" target="_blank" rel="noopener noreferrer">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg" alt="Logo" />
                  <AvatarFallback>C</AvatarFallback>
                </Avatar>
              </Link>
            )}
        </div>
        <div className="w-full text-center px-2">
          <h1 className="text-lg font-bold text-center break-words">ຍິນດີຕ້ອນຮັບສູ່ລະບົບແຈ້ງວາລະກອງປະຊຸມ</h1>
        </div>
        <div className="flex items-center justify-end">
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
                <Avatar className="h-8 w-8">
                  <AvatarImage src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg" alt="Logo" />
                  <AvatarFallback>C</AvatarFallback>
                </Avatar>
              </Button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
