"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { User } from "@prisma/client";
import { Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { useToast } from "~/hooks/use-toast";
import { settingsSchema, type SettingsValues } from "~/types";
import {
  removeNewImageFromCDN,
  removeUserOldImageFromCDN,
  updateUser,
  type RemoveImageResult,
  type UpdateUserResult,
} from "./actions";

const ImageUploadModal = dynamic(
  () => import("~/components/layout/image-upload-modal")
);
const CancelConfirmModal = dynamic(
  () => import("~/components/layout/cancel-confirm-modal")
);

export default function SettingsForm({ currentUser }: { currentUser: User }) {
  const oldImage = useRef(currentUser.picture ?? "");
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: currentUser.name ?? "",
      email: currentUser.email ?? "",
      picture: currentUser.picture ?? "",
    },
  });

  const { formState, getFieldState, handleSubmit, reset, getValues } = form;
  const { isDirty: isImageChanged } = getFieldState("picture");

  useEffect(() => {
    reset({
      name: currentUser.name ?? "",
      email: currentUser.email ?? "",
      picture: currentUser.picture ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  useEffect(() => {
    if (isImageChanged && currentUser.picture !== oldImage.current) {
      oldImage.current = currentUser.picture ?? "";
    }
  }, [currentUser.picture, isImageChanged]);

  const onSubmit = handleSubmit((data: SettingsValues) => {
    startTransition(async () => {
      try {
        if (currentUser.picture && isImageChanged) {
          const removeResult: RemoveImageResult = await removeUserOldImageFromCDN(
            data.picture,
            currentUser.picture
          );
          if (!removeResult.success) {
            console.error("Failed to remove old image from CDN:", removeResult.error);
          }
        }
        const result: UpdateUserResult = await updateUser(currentUser.id, data);
        if (result.success) {
          toast({ title: "Updated successfully!" });
        } else {
          toast({ title: result.message, variant: "destructive" });
        }
      } catch (error) {
        console.error("Settings update error:", error);
        toast({
          title: "Something went wrong. Please try again.",
          variant: "destructive",
        });
      }
    });
  });

  const handleReset = async () => {
    if (isImageChanged) {
      const removeResult: RemoveImageResult = await removeNewImageFromCDN(
        getValues().picture
      );
      if (!removeResult.success) {
        console.error("Failed to remove new image from CDN:", removeResult.error);
      }
    }
    reset();
  };

  const isFormDisabled = useMemo(
    () => formState.isSubmitting || isPending || !formState.isDirty,
    [formState.isSubmitting, isPending, formState.isDirty]
  );

  return (
    <Form {...form}>
      <form
        onSubmit={onSubmit}
        className="max-w-2xl space-y-8 rounded-md border p-6"
      >
        <FormField
          control={form.control}
          name="picture"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Picture</FormLabel>
              <FormDescription>
                Click on the avatar to upload new one.
              </FormDescription>
              <FormControl>
                <Avatar className="group relative h-28 w-28 rounded-full">
                  <AvatarImage src={field.value} alt={getValues().name ?? ""} />
                  <AvatarFallback className="text-xs">
                    {getValues().name?.[0] ?? "A"}
                  </AvatarFallback>
                  <ImageUploadModal onImageChange={field.onChange} />
                </Avatar>
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Your name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  className="bg-muted"
                  readOnly
                  placeholder="Your email address"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="inline-flex gap-x-4">
          <CancelConfirmModal reset={handleReset} isDisabled={isFormDisabled} />

          <Button type="submit" disabled={isFormDisabled}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
