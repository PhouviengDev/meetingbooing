
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from './ui/badge';
import type { Reporter } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';
import { MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import EditReporterForm from './edit-reporter-form';
import { useToast } from '@/hooks/use-toast';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ManageReportersTableProps {
  user: FirebaseUser | null;
}

export default function ManageReportersTable({ user }: ManageReportersTableProps) {
  const [reporters, setReporters] = useState<Reporter[]>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedReporter, setSelectedReporter] = useState<Reporter | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'reporters'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reportersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Reporter));
      setReporters(reportersData);
    });
    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (reporterId: string) => {
    try {
      await deleteDoc(doc(db, 'reporters', reporterId));
      toast({
        title: 'Reporter Deleted',
        description: 'The reporter has been successfully deleted.',
      });
    } catch (error) {
      console.error('Error deleting reporter: ', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not delete the reporter.',
      });
    }
  };

  const handleEditClick = (reporter: Reporter) => {
    setSelectedReporter(reporter);
    setIsEditDialogOpen(true);
  };

  const handleEditSuccess = () => {
    setIsEditDialogOpen(false);
    setSelectedReporter(null);
  };

  return (
    <>
      <div className="border rounded-lg">
        <ScrollArea className="w-full whitespace-nowrap">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden lg:table-cell">Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reporters.map((reporter) => (
                <TableRow key={reporter.id}>
                  <TableCell className="font-medium">{reporter.name}</TableCell>
                  <TableCell className="hidden lg:table-cell">{reporter.email}</TableCell>
                  <TableCell>
                    <Badge variant={reporter.status === 'active' ? 'default' : 'destructive'} className={reporter.status === 'active' ? 'bg-green-500 text-white' : ''}>
                      {reporter.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Reporter Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditClick(reporter)}>
                            Edit
                          </DropdownMenuItem>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                              Delete
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>
                       <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the reporter
                            and remove their data from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(reporter.id)}
                            className="bg-destructive hover:bg-destructive/90"
                          >
                            Confirm Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </div>
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Reporter</DialogTitle>
            <DialogDescription>
              Update the details for the reporter below.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedReporter && (
              <EditReporterForm
                reporter={selectedReporter}
                onSuccess={handleEditSuccess}
                onCancel={() => setIsEditDialogOpen(false)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
