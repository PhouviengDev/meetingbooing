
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
    <header className="bg-card p-3 border-b shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2" style={{minWidth: '60px'}}>
           {isMobile && <SidebarTrigger />}
            {isMobile && (
              <Link href="https://community.cselao.la" target="_blank" rel="noopener noreferrer">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="https://storage.googleapis.com/studioupldr-5c68f.appspot.com/user_image_uploads/01J3Q5B5B5Y4420M25327S3AWT/cse-blue-swirl-logo_1719586358893.png" alt="Logo" />
                  <AvatarFallback>C</AvatarFallback>
                </Avatar>
              </Link>
            )}
        </div>
        <div className="px-2">
          <h1 className="text-lg font-bold text-center break-words bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
            ລະບົບແຈ້ງວາລະກອງປະຊຸມ
          </h1>
        </div>
        <div className="flex items-center justify-end" style={{minWidth: '60px'}}>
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
