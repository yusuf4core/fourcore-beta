import { ComingSoonInfo, DisabledFeatureRow } from "./ComingSoon";

const APPS = [
  { name: "Apple Health", detail: "Sync workouts, activity, sleep and energy from your iPhone." },
  { name: "Health Connect (Android)", detail: "Sync activity, sleep and workouts from your Android health apps." },
  { name: "Garmin", detail: "Bring in sessions, recovery and sleep from your Garmin watch." },
  { name: "Strava", detail: "Bring your recorded activities into Training history." },
  { name: "Other wearables", detail: "Connect more training and recovery devices in the native apps." },
];

export function AppsList() {
  return (
    <div>
      {APPS.map((app) => <DisabledFeatureRow key={app.name} title={app.name} detail={app.detail} action={<ComingSoonInfo title={app.name} detail={app.detail} label={`About ${app.name}`} />} />)}
    </div>
  );
}
