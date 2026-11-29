import ShowroomApp from "@/components/ShowroomApp";
import { db } from "@/db";
import { contacts, vehicles } from "@/db/schema";
import { getBrands, serializeBrand } from "@/lib/brands";
import { serializeContact } from "@/lib/contact-data";
import { serializeVehicle } from "@/lib/vehicle-data";
import { asc, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rows, brandRows, contactRows] = await Promise.all([
    db.select().from(vehicles).orderBy(desc(vehicles.createdAt)),
    getBrands(),
    db.select().from(contacts).orderBy(asc(contacts.createdAt)),
  ]);
  return (
    <ShowroomApp
      initialVehicles={rows.map(serializeVehicle)}
      initialBrands={brandRows.map(serializeBrand)}
      initialContacts={contactRows.map(serializeContact)}
    />
  );
}
