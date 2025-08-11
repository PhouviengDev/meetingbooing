
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { collection, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { Room } from "@/lib/types";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Room name must be at least 2 characters.",
  }),
  capacity: z.coerce.number().min(1, {
    message: "Capacity must be at least 1.",
  }),
  location: z.string().min(2, {
    message: "Location must be at least 2 characters.",
  }),
  amenities: z.string().optional(),
  imageUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
});

type AddRoomFormValues = z.infer<typeof formSchema>;

interface AddRoomFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AddRoomForm({ onSuccess, onCancel }: AddRoomFormProps) {
  const { toast } = useToast();

  const form = useForm<AddRoomFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      capacity: 1,
      location: "",
      amenities: "",
      imageUrl: "",
    },
  });

  async function onSubmit(data: AddRoomFormValues) {
    try {
      const newAmenities = data.amenities
        ? data.amenities.split(',').map(amenity => ({ name: amenity.trim(), icon: 'Clipboard' })) // Default icon
        : [];

      const newRoomData = {
        name: data.name,
        capacity: data.capacity,
        location: data.location,
        amenities: newAmenities,
        imageUrl: data.imageUrl,
      };

      await addDoc(collection(db, "rooms"), newRoomData);

      toast({
        title: "Room Added!",
        description: `The room "${data.name}" has been successfully created.`,
      });
      onSuccess();
    } catch (error) {
      console.error("Error adding room: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not add the room. Please try again.",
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
              <FormLabel>Room Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Conference Room A" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="capacity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Capacity</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., 10" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Location</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Floor 2, West Wing" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="amenities"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amenities</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g., Projector, Whiteboard, Wifi"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Enter a comma-separated list of amenities.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Image URL</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/image.png" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Add Room</Button>
        </div>
      </form>
    </Form>
  );
}
