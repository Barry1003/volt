import Link from "next/link";
import { PageHead } from "@/components/console/PageHead";
import { ProductForm } from "@/components/console/ProductForm";
import { Icon } from "@/components/icons";
import { StorageOff } from "@/components/console/StorageOff";
import { photoStore } from "@/lib/photos";
import { emptyDraft } from "@/lib/product-draft";
import { staffState } from "@/lib/staff";

export default async function NewProduct() {
  if ((await staffState()).state !== "staff") return null;
  return (
    <>
      <PageHead title="New product" sub="Fill it in once: it goes on sale as soon as it's added">
        <Link href="/console/products" aria-label="Back to products" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-surface transition-colors hover:bg-ground lg:hidden">
          <Icon name="x" size={18} />
        </Link>
      </PageHead>
      {photoStore === "off" && <StorageOff />}
      <ProductForm initial={emptyDraft()} />
    </>
  );
}
