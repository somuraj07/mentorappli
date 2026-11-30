-- Profile photo: a small JPEG data URL, resized to 320x320 in the browser.
ALTER TABLE "users" ADD COLUMN "avatar_url" TEXT;
