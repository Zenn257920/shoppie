ALTER TABLE "user" ADD COLUMN "is_staff" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "proofs" ADD COLUMN "file_hash" text;--> statement-breakpoint
CREATE INDEX "proofs_file_hash_idx" ON "proofs" USING btree ("file_hash");--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "proof_duplicate_warning" boolean DEFAULT false NOT NULL;
