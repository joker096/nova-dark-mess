export interface RecordAndroidReleaseVersionResult {
  changed: boolean;
  version: string;
  reason?: string;
}

export function recordAndroidReleaseVersion(
  projectRoot: string,
  targetVersion: string,
): RecordAndroidReleaseVersionResult;
