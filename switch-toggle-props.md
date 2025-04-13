# `react-native-switch-toggle` Props Reference

This file lists common props for the `SwitchToggle` component from the `react-native-switch-toggle` library.

## Basic Props

*   `switchOn`: (Boolean) The current state of the switch (true for on, false for off). **Required**.
*   `onPress`: (Function) Callback function executed when the switch is pressed. **Required**.

## Styling Props

*   `containerStyle`: (Style Object) Style for the outer container of the switch.
*   `circleStyle`: (Style Object) Style for the draggable circle (the knob).
*   `backgroundColorOn`: (String) Background color when the switch is ON.
*   `backgroundColorOff`: (String) Background color when the switch is OFF.
*   `circleColorOn`: (String) Color of the circle when the switch is ON.
*   `circleColorOff`: (String) Color of the circle when the switch is OFF.

## Size Props

*   `containerStyle.width`: (Number) Width of the switch container.
*   `containerStyle.height`: (Number) Height of the switch container.
*   `containerStyle.borderRadius`: (Number) Border radius of the container (usually half the height).
*   `circleStyle.width`: (Number) Width of the circle.
*   `circleStyle.height`: (Number) Height of the circle.
*   `circleStyle.borderRadius`: (Number) Border radius of the circle (usually half the width/height).

## Animation Props

The library typically provides smooth animation by default. Specific animation customization props might be limited, but the transition between states is generally animated.

## Label Props (Optional)

*   `leftComponent`: (React Node) Component to render on the left side (inside the switch) when OFF.
*   `rightComponent`: (React Node) Component to render on the right side (inside the switch) when ON.
*   `buttonText`: (String) Text displayed inside the circle button.
*   `backTextRight`: (String) Text displayed on the background when the switch is ON.
*   `backTextLeft`: (String) Text displayed on the background when the switch is OFF.

*Note: Refer to the official library documentation for the most up-to-date and complete list of props.*
