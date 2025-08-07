import Header from '@/components/header';
import MeetingBookingForm from '@/components/meeting-booking-form';
import MeetingDashboard from '@/components/meeting-dashboard';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 xl:col-span-4">
            <MeetingBookingForm />
          </div>
          <div className="lg:col-span-7 xl:col-span-8">
            <MeetingDashboard />
          </div>
        </div>
      </main>
    </div>
  );
}
