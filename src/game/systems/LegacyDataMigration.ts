import { MissionStorage } from '../missions/MissionStorage';
import type { CrazyGamesDataStorage } from './CrazyGamesDataStorage';
import { ProgressStorage } from './ProgressStorage';
import { RUNVERSE_STORAGE_KEYS } from './StorageKeys';

export class LegacyDataMigration {
  migrate(storage: CrazyGamesDataStorage): boolean {
    if (!storage.usesCrazyGamesDataModule) return false;

    try {
      if (storage.getItem(RUNVERSE_STORAGE_KEYS.crazyGamesMigration) === 'complete') {
        return true;
      }

      const legacyStorage = window.localStorage;
      const cloudProgressStorage = new ProgressStorage(storage);
      cloudProgressStorage.loadFrom(storage, false);
      const legacyProgressStorage = new ProgressStorage(storage);
      const legacyProfile = legacyProgressStorage.loadFrom(legacyStorage, false);

      let completed = true;
      if (
        !cloudProgressStorage.hasAnySavedData &&
        legacyProgressStorage.hasValidSavedData
      ) {
        completed = cloudProgressStorage.save(legacyProfile) && completed;
      }

      const cloudMissionStorage = new MissionStorage(storage);
      cloudMissionStorage.loadFrom(storage);
      const legacyMissionStorage = new MissionStorage(storage);
      const legacyMissions = legacyMissionStorage.loadFrom(legacyStorage);
      if (
        !cloudMissionStorage.hasAnySavedData &&
        legacyMissionStorage.hasValidSavedData &&
        legacyMissions
      ) {
        completed = cloudMissionStorage.save(legacyMissions) && completed;
      }

      const cloudControlsIntro = storage.getItem(RUNVERSE_STORAGE_KEYS.controlsIntro);
      if (cloudControlsIntro === null) {
        const legacyControlsIntro = legacyStorage.getItem(
          RUNVERSE_STORAGE_KEYS.controlsIntro,
        );
        if (legacyControlsIntro === 'seen') {
          storage.setItem(RUNVERSE_STORAGE_KEYS.controlsIntro, legacyControlsIntro);
        }
      }

      if (!completed || !storage.usesCrazyGamesDataModule) return false;
      storage.setItem(RUNVERSE_STORAGE_KEYS.crazyGamesMigration, 'complete');
      return true;
    } catch (error: unknown) {
      console.warn('RUNVERSE could not complete its one-time CrazyGames save migration.', error);
      return false;
    }
  }
}
