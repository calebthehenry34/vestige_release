import { Avatar, AvatarProps } from "@rneui/themed";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ImageSourcePropType,
  StyleSheet,
} from "react-native";
import { getDefaultAvatar, getMediaUrl } from "../../utils/imageUtils";

interface ProfileAvatarProps extends Omit<AvatarProps, "source"> {
  username: string;
  profilePicture?: string | null;
  updatedAt?: string | Date | null;
  isProfileScreen?: boolean;
  rounded?: boolean;
  size?: number;
  showPlaceholder?: boolean; // Keep placeholder logic for initial load
}

const ProfileAvatar = React.memo(
  ({
    username,
    profilePicture,
    updatedAt,
    isProfileScreen = false,
    rounded = false,
    size = 40,
    showPlaceholder = true,
    ...props
  }: ProfileAvatarProps) => {
    const [imageError, setImageError] = useState(false);
    // isLoading might still be useful for the initial placeholder, reset on prop change
    const [isLoading, setIsLoading] = useState(true);

    // Reset loading and error state when profilePicture prop changes
    useEffect(() => {
      setImageError(false);
      setIsLoading(true);
    }, [profilePicture]);

    const handleImageError = (error: any) => {
      if (!imageError) {
        // Determine the URI that was attempted
        let attemptedUri = "N/A";
        if (
          typeof source === "object" &&
          source !== null &&
          !Array.isArray(source) &&
          "uri" in source &&
          typeof source.uri === "string"
        ) {
          attemptedUri = source.uri;
        }

        // Log the error with clearer details
        console.error("[ProfileAvatar] Image load error:", {
          username,
          profilePicture, // Original prop value provided to the component
          attemptedUri: attemptedUri, // The URI that was actually passed to the Image component
          rawError: error?.nativeEvent?.error || "Unknown error", // Raw error from native event
        });
        setImageError(true);
      }
      setIsLoading(false);
    };

    const handleImageLoadEnd = () => {
      setIsLoading(false);
    };

    const source = useMemo((): ImageSourcePropType => {
      if (!profilePicture || typeof profilePicture !== "string") {
        return getDefaultAvatar();
      }
      // Always process the URL through getMediaUrl to ensure consistent handling
      // (e.g., CloudFront routing, potential transformations)
      const baseUrl = getMediaUrl(profilePicture);

      if (!baseUrl) {
        console.warn(
          `[ProfileAvatar] getMediaUrl returned empty for profilePicture: ${profilePicture}`
        );
        return getDefaultAvatar();
      }
      return { uri: baseUrl };
    }, [profilePicture]); // Depend only on profilePicture

    // Use profilePicture itself as the key to force re-render on change
    const imageKey = useMemo(
      () => profilePicture || "default",
      [profilePicture]
    );

    // Calculate border radius
    const borderRadius = rounded ? size / 2 : isProfileScreen ? 0 : 8;

    // Determine final source, use default if error occurred
    const finalSource = imageError ? getDefaultAvatar() : source;

    // Show placeholder only if loading and requested
    const showLoadingPlaceholder =
      isLoading && showPlaceholder && !imageError && profilePicture;

    return (
      <Avatar
        {...props}
        key={imageKey} // Force re-render when URL changes
        source={finalSource}
        containerStyle={[
          styles.avatarContainer,
          {
            width: size,
            height: size,
            borderRadius,
            marginRight: isProfileScreen ? 0 : 5,
          },
          props.containerStyle,
        ]}
        size={size}
        imageProps={{
          style: [styles.avatarImage, { borderRadius }],
          onError: handleImageError,
          onLoadEnd: handleImageLoadEnd,
        }}
        renderPlaceholderContent={
          showLoadingPlaceholder ? (
            <ActivityIndicator size="small" color="#999999" />
          ) : undefined
        }
      />
    );
  }
);

const styles = StyleSheet.create({
  avatarContainer: {
    overflow: "hidden",
    // aspectRatio: 1, // Removed fixed aspect ratio
    backgroundColor: "#e0e0e0", // Background for placeholder
  },
  avatarImage: {
    resizeMode: "cover",
    width: "100%",
    height: "100%",
  },
  loadingContainer: {
    // Style for the placeholder View if needed separately
    justifyContent: "center",
    alignItems: "center",
  },
});

export default ProfileAvatar;
