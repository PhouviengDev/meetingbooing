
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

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
  status: z.enum(['available', 'occupied']).optional(),
  imageUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
});

type EditRoomFormValues = z.infer<typeof formSchema>;

interface EditRoomFormProps {
  room: Room;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function EditRoomForm({ room, onSuccess, onCancel }: EditRoomFormProps) {
  const { toast } = useToast();

  const form = useForm<EditRoomFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: room.name,
      capacity: room.capacity,
      location: room.location,
      amenities: room.amenities?.map(a => a.name).join(', ') || '',
      status: room.status || 'available',
      imageUrl: room.imageUrl || '',
    },
  });

  async function onSubmit(data: EditRoomFormValues) {
    try {
      const roomRef = doc(db, 'rooms', room.id);

      const updatedAmenities = data.amenities
        ? data.amenities.split(',').map(amenity => ({ name: amenity.trim(), icon: 'Clipboard' })) // Default icon
        : [];

      const updatedRoomData = {
        name: data.name,
        capacity: data.capacity,
        location: data.location,
        amenities: updatedAmenities,
        status: data.status,
        imageUrl: data.imageUrl,
      };

      await updateDoc(roomRef, updatedRoomData);
      
      toast({
        title: "Room Updated!",
        description: `The room "${data.name}" has been successfully updated.`,
      });
      onSuccess();
    } catch (error) {
       console.error("Error updating room: ", error);
       toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update the room. Please try again.",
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
              <FormLabel>ຊື່ຫ້ອງ</FormLabel>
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
              <FormLabel>ຈຳນວນຄົນ</FormLabel>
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
              <FormLabel>ສະຖານທີ່</FormLabel>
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
              <FormLabel>ສິ່ງອຳນວຍຄວາມສະດວກ</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g., Projector, Whiteboard, Wifi"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                ໃສ່ລາຍການສິ່ງອໍານວຍຄວາມສະດວກໂດຍຂັ້ນດ້ວຍເຄື່ອງໝາຍຈຸດ.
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
              <FormLabel>URL ຮູບພາບ</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/image.png" {...field} />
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
              <FormLabel>ສະຖານະ</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="available">ວ່າງ</SelectItem>
                  <SelectItem value="occupied">ຖືກຈອງແລ້ວ</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            ຍົກເລີກ
          </Button>
          <Button type="submit">ບັນທຶກການປ່ຽນແປງ</Button>
        </div>
      </form>
    </Form>
  );
}
