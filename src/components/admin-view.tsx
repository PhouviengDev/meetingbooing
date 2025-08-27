
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import ManageRoomsTable from './manage-rooms-table';
import ManageEmployeesTable from './manage-employees-table';
import ManageOrganizersTable from './manage-organizers-table';
import { Button } from './ui/button';
import { Plus, Search, User, Shield } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import AddRoomForm from './add-room-form';
import AddEmployeeForm from './add-employee-form';
import AddOrganizerForm from './add-organizer-form';
import { Input } from './ui/input';
import ManageAdminsTable from './manage-admins-table';
import AddAdminForm from './add-admin-form';
import ManageReportersTable from './manage-reporters-table';
import AddReporterForm from './add-reporter-form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import type { User as FirebaseUser } from 'firebase/auth';

interface AdminViewProps {
  user: FirebaseUser | null;
}

export default function AdminView({ user }: AdminViewProps) {
  const [isAddRoomDialogOpen, setIsAddRoomDialogOpen] = useState(false);
  const [isAddEmployeeDialogOpen, setIsAddEmployeeDialogOpen] = useState(false);
  const [isAddOrganizerDialogOpen, setIsAddOrganizerDialogOpen] = useState(false);
  const [isAddAdminDialogOpen, setIsAddAdminDialogOpen] = useState(false);
  const [isAddReporterDialogOpen, setIsAddReporterDialogOpen] = useState(false);
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
  const [organizerSearchTerm, setOrganizerSearchTerm] = useState('');

  const handleAddRoomSuccess = () => {
    setIsAddRoomDialogOpen(false);
  };

  const handleAddEmployeeSuccess = () => {
    setIsAddEmployeeDialogOpen(false);
  };
  
  const handleAddOrganizerSuccess = () => {
    setIsAddOrganizerDialogOpen(false);
  };

  const handleAddAdminSuccess = () => {
    setIsAddAdminDialogOpen(false);
  };

  const handleAddReporterSuccess = () => {
    setIsAddReporterDialogOpen(false);
  };

  if (!user) {
    return (
        <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">Please sign in to view the admin panel.</p>
        </div>
    );
  }


  return (
    <>
      <div className="space-y-6">
        <header>
          <h1 className="text-xl font-bold">Admin Panel</h1>
        </header>

        <Tabs defaultValue="organizer">
          <TabsList className="grid w-full grid-cols-2 rounded-none border-b bg-transparent p-0">
            <TabsTrigger value="organizer" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                <User className="mr-2 h-4 w-4" />
                Organizer
            </TabsTrigger>
            <TabsTrigger value="administrator" className="relative h-10 rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none">
                <Shield className="mr-2 h-4 w-4" />
                Administrator
            </TabsTrigger>
          </TabsList>
          <TabsContent value="organizer" className="mt-6 space-y-6">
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
                <ManageRoomsTable user={user} />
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
              <CardContent className="space-y-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Filter by name or email..." 
                        className="pl-10" 
                        value={employeeSearchTerm}
                        onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                    />
                </div>
                <ManageEmployeesTable searchTerm={employeeSearchTerm} user={user} />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="administrator" className="mt-6 space-y-6">
            <Card>
              <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <CardTitle>Manage Organizers</CardTitle>
                  <CardDescription>
                    Here you can view, add, edit, or delete organizers.
                  </CardDescription>
                </div>
                <Button onClick={() => setIsAddOrganizerDialogOpen(true)} size="sm" className="w-full md:w-auto">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Organizer
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                 <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Filter by name or email..." 
                        className="pl-10" 
                        value={organizerSearchTerm}
                        onChange={(e) => setOrganizerSearchTerm(e.target.value)}
                    />
                </div>
                <ManageOrganizersTable searchTerm={organizerSearchTerm} user={user} />
              </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Manage Admins</CardTitle>
                        <CardDescription>
                            Here you can view, add, edit, or delete administrators.
                        </CardDescription>
                    </div>
                    <Button onClick={() => setIsAddAdminDialogOpen(true)} size="sm" className="w-full md:w-auto">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Admin
                    </Button>
                </CardHeader>
                <CardContent>
                    <ManageAdminsTable user={user} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Manage Reporters</CardTitle>
                        <CardDescription>
                            Here you can view, add, edit, or delete reporters.
                        </CardDescription>
                    </div>
                    <Button onClick={() => setIsAddReporterDialogOpen(true)} size="sm" className="w-full md:w-auto">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Reporter
                    </Button>
                </CardHeader>
                <CardContent>
                    <ManageReportersTable user={user} />
                </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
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
      <Dialog open={isAddOrganizerDialogOpen} onOpenChange={setIsAddOrganizerDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a New Organizer</DialogTitle>
            <DialogDescription>
              Fill out the details below to add a new organizer.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <AddOrganizerForm
              onSuccess={handleAddOrganizerSuccess}
              onCancel={() => setIsAddOrganizerDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
       <Dialog open={isAddAdminDialogOpen} onOpenChange={setIsAddAdminDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a New Admin</DialogTitle>
            <DialogDescription>
              Fill out the details below to add a new admin.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <AddAdminForm
              onSuccess={handleAddAdminSuccess}
              onCancel={() => setIsAddAdminDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={isAddReporterDialogOpen} onOpenChange={setIsAddReporterDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a New Reporter</DialogTitle>
            <DialogDescription>
              Fill out the details below to add a new reporter.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <AddReporterForm
              onSuccess={handleAddReporterSuccess}
              onCancel={() => setIsAddReporterDialogOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
