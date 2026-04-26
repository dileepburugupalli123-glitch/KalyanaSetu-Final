import { useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Star, Trash2, Upload, ImagePlus } from "lucide-react";

interface Photo {
  id: string;
  storage_path: string;
  is_primary: boolean;
  sort_order: number;
  signedUrl?: string;
}

export function PhotoManager({ profileId }: { profileId: string }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const refresh = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profile_photos")
      .select("id, storage_path, is_primary, sort_order")
      .eq("profile_id", profileId)
      .order("sort_order", { ascending: true });
    if (error) {
      toast.error("Could not load photos");
      setLoading(false);
      return;
    }
    const withUrls = await Promise.all(
      (data ?? []).map(async (p) => {
        const { data: signed } = await supabase.storage
          .from("profile-photos")
          .createSignedUrl(p.storage_path, 60 * 60);
        return { ...p, signedUrl: signed?.signedUrl } as Photo;
      })
    );
    setPhotos(withUrls);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (photos.length + files.length > 6) {
      toast.error("You can upload up to 6 photos");
      return;
    }
    setUploading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not signed in");

      let nextSort = (photos[photos.length - 1]?.sort_order ?? -1) + 1;
      let isFirst = photos.length === 0;

      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image`);
          continue;
        }
        // Client-side compression (max 1.2MB, 1600px)
        const compressed = await imageCompression(file, {
          maxSizeMB: 1.2,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
          fileType: "image/jpeg",
        });
        const fileName = `${crypto.randomUUID()}.jpg`;
        const path = `${userData.user.id}/${fileName}`;
        const { error: upErr } = await supabase.storage
          .from("profile-photos")
          .upload(path, compressed, { contentType: "image/jpeg", upsert: false });
        if (upErr) throw upErr;
        const { error: insErr } = await supabase.from("profile_photos").insert({
          profile_id: profileId,
          storage_path: path,
          is_primary: isFirst,
          sort_order: nextSort,
        });
        if (insErr) throw insErr;
        nextSort += 1;
        isFirst = false;
      }
      toast.success("Photos uploaded");
      await refresh();
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const removePhoto = async (photo: Photo) => {
    const { error: delObj } = await supabase.storage
      .from("profile-photos")
      .remove([photo.storage_path]);
    if (delObj) {
      toast.error("Could not delete file");
      return;
    }
    const { error } = await supabase.from("profile_photos").delete().eq("id", photo.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    // If removed was primary, promote first remaining
    if (photo.is_primary) {
      const remaining = photos.filter((p) => p.id !== photo.id);
      if (remaining[0]) {
        const { error: promoErr } = await supabase
          .from("profile_photos")
          .update({ is_primary: true })
          .eq("id", remaining[0].id);
        if (promoErr) toast.error("Could not promote new primary photo");
      }
    }
    toast.success("Photo removed");
    await refresh();
  };

  const setPrimary = async (photo: Photo) => {
    // unset old primary
    await supabase
      .from("profile_photos")
      .update({ is_primary: false })
      .eq("profile_id", profileId)
      .eq("is_primary", true);
    const { error } = await supabase
      .from("profile_photos")
      .update({ is_primary: true })
      .eq("id", photo.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Primary photo updated");
    refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl font-semibold text-foreground">
            Profile photos
          </h3>
          <p className="text-sm text-muted-foreground">
            Upload up to 6 photos. They are compressed in your browser before upload
            and stay private until your profile is verified.
          </p>
        </div>
        <Button
          onClick={() => inputRef.current?.click()}
          disabled={uploading || photos.length >= 6}
          className="bg-gradient-brand text-primary-foreground"
        >
          {uploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Upload className="mr-2 h-4 w-4" />
          )}
          Upload photos
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        {loading && (
          <div className="col-span-full py-10 text-center text-muted-foreground">
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
          </div>
        )}
        {!loading && photos.length === 0 && (
          <Card className="col-span-full border-dashed border-gold/40 bg-cream-soft/40 p-10 text-center">
            <ImagePlus className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-3 font-serif text-lg text-foreground">No photos yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              A clear face photo dramatically improves match interest.
            </p>
          </Card>
        )}
        {photos.map((p) => (
          <Card key={p.id} className="group relative overflow-hidden border-border/60 bg-card">
            <div className="aspect-[3/4] w-full overflow-hidden bg-muted">
              {p.signedUrl ? (
                <img
                  src={p.signedUrl}
                  alt="Profile"
                  className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              )}
            </div>
            {p.is_primary && (
              <span className="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-xs font-medium text-primary-foreground shadow">
                Primary
              </span>
            )}
            <div className="flex items-center justify-between gap-2 p-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPrimary(p)}
                disabled={p.is_primary}
                className="text-xs"
              >
                <Star className="mr-1 h-3.5 w-3.5" /> Set primary
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => removePhoto(p)}
                className="text-xs text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
