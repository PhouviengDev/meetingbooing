
"use client";

import React from 'react';
import type { Room } from '@/lib/types';
import {
  Users,
  MapPin,
  Monitor,
  Presentation,
  Wifi,
  Projector,
  Clipboard,
  Phone,
  Tv,
  Laptop,
  Coffee,
  Volume2,
  Mic,
  Edit,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

const iconMap: { [key: string]: React.ElementType } = {
  Monitor,
  Presentation,
  Wifi,
  Projector,
  Clipboard,
  Phone,
  Tv,
  Laptop,
  Coffee,
  Volume2,
  Mic,
};

export default function RoomCard({ room, onEdit }: { room: Room, onEdit: (room: Room) => void }) {
  const displayedAmenities = room.amenities.slice(0, 3);
  const remainingAmenities = room.amenities.length - 3;

  return (
    <Card className="flex flex-col h-full bg-gradient-to-br from-blue-50 via-purple-50 to-gray-50 text-gray-800">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-xl font-bold">{room.name}</CardTitle>
        <div className="flex items-center gap-2">
            {room.status === 'occupied' && (
            <Badge
                variant={'destructive'}
            >
                Booked
            </Badge>
            )}
             <Button variant="ghost" size="icon" className="text-muted-foreground h-6 w-6" onClick={() => onEdit(room)}>
                <Edit className="w-4 h-4"/>
            </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-between">
        <div>
          <div className="flex items-center text-muted-foreground text-sm mb-4 space-x-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>{room.capacity} people</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{room.location}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            {displayedAmenities.map(amenity => {
              const Icon = iconMap[amenity.icon];
              return (
                <Badge key={amenity.name} variant="outline" className="font-normal bg-white/50">
                  {Icon && <Icon className="h-4 w-4 mr-1.5" />}
                  {amenity.name}
                </Badge>
              );
            })}
            {remainingAmenities > 0 && (
              <Badge variant="outline" className="font-normal bg-white/50">
                +{remainingAmenities} more
              </Badge>
            )}
          </div>
        </div>
        <div className="text-sm text-muted-foreground mt-auto pt-4 border-t border-gray-200">
          {room.meetingsToday > 0
            ? `${room.meetingsToday} meeting${room.meetingsToday > 1 ? 's' : ''} today`
            : 'ມື້ນີ້ ບໍ່ມີປະຊຸມ'}
        </div>
      </CardContent>
    </Card>
  );
}
