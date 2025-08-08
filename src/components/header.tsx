
"use client";

import React from 'react';
import { SidebarTrigger } from './ui/sidebar';

export default function Header({ isMobile }: { isMobile: boolean }) {
  return (
    <header className="bg-muted p-3 border-b">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
           {isMobile && <SidebarTrigger />}
          <div>
            <h1 className="text-lg font-bold">ຍິນດີຕ້ອນຮັບສູ່ລະບົບແຈ້ງວາລະປະຊຸມ</h1>
          </div>
        </div>
      </div>
    </header>
  );
}
