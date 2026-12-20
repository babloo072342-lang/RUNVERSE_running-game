import { CharacterModel, type CharacterRig } from './model/CharacterModel';
import { CharacterMaterials } from './model/CharacterMaterials';
import { CharacterParts } from './model/CharacterParts';

export class PlayerFactory {
  readonly materials = new CharacterMaterials();
  readonly parts = new CharacterParts();
  private readonly characterModel = new CharacterModel(this.parts, this.materials);

  create(): CharacterRig {
    return this.characterModel.create();
  }

  dispose(): void {
    this.parts.dispose();
    this.materials.dispose();
  }
}
