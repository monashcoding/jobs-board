import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";

export function showUndoToast({
  id,
  message,
  onUndo,
}: {
  id: string;
  message: string;
  onUndo: () => void;
}) {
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
}
