-- What the bot answers when a customer asks. Empty: the question goes to the staff.
ALTER TABLE "Settings" ADD COLUMN "hours" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "address" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "phone" TEXT NOT NULL DEFAULT '';
