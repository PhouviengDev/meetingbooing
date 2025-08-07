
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
import AddEmployeeForm from './add-employee-form';

export default function AdminView() {
  const [isAddRoomDialogOpen, setIsAddRoomDialogOpen] = useState(false);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);

  const handleAddRoomSuccess = () => {
    setIsAddRoomDialogOpen(false);
  };

  const handleAddEmployeeSuccess = () => {
    setIsAddEmployeeDialogOpen(false);
  };

  return (
    <>
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Manage your rooms and settings.</p>
        </header>
        <Card>
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Manage Rooms</CardTitle>
              <CardDescription>
                Here you can view, add, edit, or delete meeting rooms.
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddRoomDialogOpen(true)} size="sm" className="w-full md:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Add Room
            </Button>
          </CardHeader>
          <CardContent>
            <ManageRoomsTable />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle>Manage Employees</CardTitle>
              <CardDescription>
                Here you can view employee information.
              </CardDescription>
            </div>
             <Button onClick={() => setIsAddEmployeeDialogOpen(true)} size="sm" className="w-full md:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Add Employee
            </Button>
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
      <Dialog open={isAddEmployeeDialogOpen} onOpenChange={setIsAddEmployeeDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a New Employee</DialogTitle>
            <DialogDescription>
              Fill out the details below to add a new employee.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <AddEmployeeForm
              onSuccess={handleAddEmployeeSuccess}
              onCancel={() => setIsAddEmployeeDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
