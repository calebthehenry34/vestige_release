# Stories Feature

This directory contains the components and logic for the Stories feature in Vestige. The architecture has been designed to be modular, making components reusable for other features like Sixes.

## Architecture Overview

The Stories feature is split into several modular components that handle specific aspects of the UI and functionality:

```
stories/
├── components/
│   ├── StoryMedia/        - Handles displaying of video/image media
│   ├── StoryHeader/       - Header UI with user info and actions
│   ├── StoryProgress/     - Progress indicators for stories
│   ├── StoryActions/      - Like and share actions
│   ├── StoryTile/         - Tiles shown on the home feed
│   ├── StoryViewer/       - Container component with vertical scrolling
│   └── index.ts           - Exports all components
├── hooks/
│   ├── useStoryPreloader.ts  - Preloads stories for smooth viewing
│   └── useStoryVideoPlayer.ts - Manages video playback in stories
└── README.md              - This file
```

## Vertical Scrolling Architecture

The StoryViewer now supports vertical scrolling for better user experience. Key components:

1. `ModularStoryViewer`: Main container that orchestrates all components
2. `AnimatedScrollView`: Enhanced ScrollView for smooth vertical scrolling
3. Touch/gesture handlers divided into three regions:
   - Left side: Previous story
   - Center: Pause/Play
   - Right side: Next story

## Component Guidelines

### StoryMedia
Responsible for displaying media (images/videos) with loading states:
- Handles both image and video media types
- Manages loading states and errors
- Reports progress for videos

### StoryHeader
Displays user information and control buttons:
- Profile picture, username, and timestamp
- Menu with options like delete/report
- Exit button

### StoryProgress
Shows navigation progress:
- Supports both vertical and horizontal layouts
- Animates progress through stories
- Can be configured for different styles

### StoryActions
Bottom action bar for interactions:
- Like functionality
- Share option
- Display of likes

### StoryTile/EmptyStoryTile
Components for the home feed:
- Shows user stories in preview tile format
- EmptyStoryTile for "Add Story" functionality

## Reusing for Sixes Feature

To reuse these components for Sixes:

1. Import the needed components from `features/stories/components`
2. Create a Sixes-specific container component that uses the same modular components
3. Customize styling or behavior as needed

Example:
```typescript
import { 
  StoryMedia, 
  StoryProgress, 
  StoryActions 
} from '../stories/components';

const SixesTile = ({ item }) => {
  // Sixes-specific implementation
  return (
    <View>
      <StoryMedia story={item} isActive={true} isPaused={false} />
      {/* Sixes-specific UI elements */}
    </View>
  );
};
```

## Best Practices

1. Keep components focused on a single responsibility
2. Pass all required props explicitly
3. Use the exported components from index.ts for consistency
4. Handle errors gracefully with fallbacks
5. Maintain responsive design across different screen sizes
