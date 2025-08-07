
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import ManageRoomsTable from './manage-rooms-table';
import ManageEmployeesTable from './manage-employees-table';

export default function AdminView() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Admin Panel</h1>
        <p className="text-muted-foreground">Manage your rooms and settings.</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Manage Rooms</CardTitle>
          <CardDescription>
            Here you can view, add, edit, or delete meeting rooms.
          </CardDescription>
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
  );
}
