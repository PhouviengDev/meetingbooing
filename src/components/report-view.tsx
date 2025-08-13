
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

export default function ReportView() {
  return (
    <div className="mt-6">
      <Card>
        <CardHeader>
          <CardTitle>Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">The reporting feature is not yet available. Please check back later.</p>
        </CardContent>
      </Card>
    </div>
  );
}
