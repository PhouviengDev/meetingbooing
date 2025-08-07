
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

export default function AdminView() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Admin Panel</h1>
      <Card>
        <CardHeader>
          <CardTitle>Welcome to the Admin View</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This is where you can manage users, settings, and other administrative tasks.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
