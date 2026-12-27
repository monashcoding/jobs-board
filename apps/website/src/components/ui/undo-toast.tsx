import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";

export function showUndoToast({
  message,
  onUndo,
}: {
  message: string;
  onUndo: () => void;
}): string {
  const id = `undo-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  notifications.show({
    id,
    className: "mploy-popover mploy-toast",
    autoClose: 6000,
    message: (
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm">{message}</Text>
        <Button
          size="compact-xs"
          variant="subtle"
          color="accent"
          onClick={() => {
            notifications.hide(id);
            onUndo();
          }}
        >
          Undo
        </Button>
      </Group>
    ),
  });

  return id;
}

export function showErrorToast(message: string) {
  notifications.show({ color: "red", className: "mploy-popover", message });
}
