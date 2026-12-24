import { Switch } from '@/components/ui/switch';
import { useSetGoal } from '@onekind/peekaboo-api-client/react';

export function GoalSwitch({ site, name, goal }: { site: string; name: string; goal: boolean }) {
  const setGoal = useSetGoal(site);
  return (
    <Switch
      aria-label={`Goal: ${name}`}
      className="align-middle after:inset-x-0"
      checked={setGoal.isPending ? setGoal.variables.on : goal}
      onCheckedChange={(on) => setGoal.mutate({ name, on })}
    />
  );
}
