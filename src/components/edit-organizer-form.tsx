
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { Organizer } from "@/lib/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Organizer name must be at least 2 characters.",
  }),
  mobilePhone: z.string().min(1, { message: "Mobile phone is required." }),
  email: z.string().email({
    message: "Please enter a valid email address.",
  }),
  office: z.string().optional(),
  status: z.enum(['active', 'inactive']),
});

type EditOrganizerFormValues = z.infer<typeof formSchema>;

interface EditOrganizerFormProps {
  organizer: Organizer;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function EditOrganizerForm({ organizer, onSuccess, onCancel }: EditOrganizerFormProps) {
  const { toast } = useToast();

  const form = useForm<EditOrganizerFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: organizer.name,
      mobilePhone: organizer.mobilePhone,
      email: organizer.email,
      office: organizer.office || '',
      status: organizer.status,
    },
  });

  async function onSubmit(data: EditOrganizerFormValues) {
    try {
      const organizerRef = doc(db, 'organizers', organizer.id);
      await updateDoc(organizerRef, data);
      
      toast({
        title: "Organizer Updated!",
        description: `The details for "${data.name}" have been successfully updated.`,
      });
      onSuccess();
    } catch (error) {
      console.error("Error updating organizer: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update the organizer. Please try again.",
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Organizer Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., John Doe" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="mobilePhone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile Phone</FormLabel>
              <FormControl>
                <Input placeholder="e.g., 02012345678" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="e.g., john.doe@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="office"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Office</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Vientiane" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save Changes</Button>
        </div>
      </form>
    </Form>
  );
}
