
"use client";

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, deleteDoc, doc, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from './ui/button';
import { MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import type { Organizer } from '@/lib/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import EditOrganizerForm from './edit-organizer-form';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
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

interface ManageOrganizersTableProps {
  searchTerm: string;
  user: FirebaseUser | null;
}

export default function ManageOrganizersTable({ searchTerm, user }: ManageOrganizersTableProps) {
  const [organizers, setOrganizers] = useState<Organizer[]>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [selectedOrganizer, setSelectedOrganizer] = React.useState<Organizer | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'organizers'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const organizersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Organizer));
      setOrganizers(organizersData);
    });
    return () => unsubscribe();
  }, [user]);

  const filteredOrganizers = organizers.filter(organizer =>
    organizer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    organizer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (organizerId: string) => {
    try {
      await deleteDoc(doc(db, 'organizers', organizerId));
      toast({
        title: 'Organizer Deleted',
        description: 'The organizer has been successfully deleted.',
      });
    } catch (error) {
      console.error('Error deleting organizer: ', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not delete the organizer.',
      });
    }
  };

  const handleEditClick = (organizer: Organizer) => {
    setSelectedOrganizer(organizer);
    setIsEditDialogOpen(true);
  };

  const handleEditSuccess = () => {
    setIsEditDialogOpen(false);
    setSelectedOrganizer(null);
  };


  return (
    <>
      <div className="border rounded-lg">
        <ScrollArea className="w-full whitespace-nowrap">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden lg:table-cell">Mobile Phone</TableHead>
                <TableHead className="hidden lg:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Office</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrganizers.map((organizer) => (
                <TableRow key={organizer.id}>
                  <TableCell className="font-medium">{organizer.name}</TableCell>
                  <TableCell className="hidden lg:table-cell">{organizer.mobilePhone}</TableCell>
                  <TableCell className="hidden lg:table-cell">{organizer.email}</TableCell>
                  <TableCell className="hidden lg:table-cell">{organizer.office}</TableCell>
                   <TableCell>
                    <Badge variant={organizer.status === 'inactive' ? 'destructive' : 'default'} className={organizer.status === 'active' ? 'bg-green-500 text-white' : ''}>
                      {organizer.status === 'active' ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Organizer Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditClick(organizer)}>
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
                            This action cannot be undone. This will permanently delete the organizer
                            and remove their data from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(organizer.id)}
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
            <DialogTitle>Edit Organizer</DialogTitle>
            <DialogDescription>
              Update the details for the organizer below.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedOrganizer && (
              <EditOrganizerForm
                organizer={selectedOrganizer}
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
