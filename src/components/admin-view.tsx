
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import ManageRoomsTable from './manage-rooms-table';
import ManageEmployeesTable from './manage-employees-table';
import { Button } from './ui/button';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import AddRoomForm from './add-room-form';

export default function AdminView() {
  const [isAddRoomDialogOpen, setIsAddRoomDialogOpen] = useState(false);

  const handleAddRoomSuccess = () => {
    setIsAddRoomDialogOpen(false);
  };

  return (
    <>
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Manage your rooms and settings.</p>
        </header>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Manage Rooms</CardTitle>
              <CardDescription>
                Here you can view, add, edit, or delete meeting rooms.
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddRoomDialogOpen(true)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Room
            </Button>
          </CardHeader>
          <CardContent>
            <ManageRoomsTable />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manage Employees</CardTitle>
            <CardDescription>
              Here you can view employee information.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ManageEmployeesTable />
          </CardContent>
        </Card>
      </div>

      <Dialog open={isAddRoomDialogOpen} onOpenChange={setIsAddRoomDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a New Room</DialogTitle>
            <DialogDescription>
              Fill out the details below to add a new meeting room.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <AddRoomForm
              onSuccess={handleAddRoomSuccess}
              onCancel={() => setIsAddRoomDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
