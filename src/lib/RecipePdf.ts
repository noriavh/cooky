import type { jsPDF } from 'jspdf';
import { ComposedRecipe } from '@/domain/ComposedRecipe';
import type { RecipePart } from '@/domain/ComposedRecipe';
import { NumberedSteps } from '@/domain/NumberedSteps';
import { Quantity } from '@/domain/Quantity';
import { RecipeCard } from '@/domain/RecipeCard';
import type { RecipeServing } from '@/domain/RecipeServing';
import type { Ingredient, Recipe, Step } from '@/domain/Rows';
import { SearchText } from '@/domain/SearchText';

type Colour = [number, number, number];

const GREEN: Colour = [30, 107, 67];
const INK: Colour = [23, 36, 28];
const MUTED: Colour = [82, 99, 90];
const LINE: Colour = [220, 229, 216];
const MARGIN = 20;

class RecipePhoto {
  constructor(private readonly url: string) {}

  async Canvas(): Promise<HTMLCanvasElement> {
    const image: HTMLImageElement = new Image();
    image.crossOrigin = 'anonymous';
    image.src = this.url;
    await image.decode();
    const scale: number = Math.min(1, 1400 / Math.max(image.width, image.height));
    const canvas: HTMLCanvasElement = document.createElement('canvas');
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
}

export class RecipePdf {
  private y: number = MARGIN;

  constructor(
    private readonly recipe: Recipe,
    private readonly serving: RecipeServing,
    private readonly page: jsPDF,
  ) {}

  async Save(): Promise<void> {
    this.WriteTitle();
    await this.DrawPhoto();
    this.WriteIngredients();
    this.WriteSteps();
    this.WriteFooters();
    this.page.save(`cooky-${new SearchText(this.recipe.title).Key().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`);
  }

  private WriteTitle(): void {
    this.Style(22, INK, 'bold');
    this.WriteLines(this.recipe.title, 9, 0);
    this.Style(10, MUTED, 'normal');
    const card: RecipeCard = new RecipeCard(this.recipe);
    const facts: string[] = [card.Timing(), card.Facts(), this.serving.Label()];
    this.WriteLines(facts.filter((fact) => fact !== '').join(' · '), 5, 0);
    if (this.recipe.description) this.WriteLines(this.recipe.description, 5, 0);
    this.y += 4;
  }

  private async DrawPhoto(): Promise<void> {
    if (!this.recipe.image_url) return;
    try {
      const canvas: HTMLCanvasElement = await new RecipePhoto(this.recipe.image_url).Canvas();
      const width: number = Math.min(this.Width(), (75 * canvas.width) / canvas.height);
      const height: number = (width * canvas.height) / canvas.width;
      this.page.addImage(canvas.toDataURL('image/jpeg', 0.85), 'JPEG', MARGIN, this.y, width, height);
      this.y += height + 12;
    } catch {
      this.y += 4;
    }
  }

  private WriteIngredients(): void {
    this.WriteHeading('Ingrédients');
    for (const part of this.Parts('ingredients')) {
      this.WritePartTitle(part);
      for (const ingredient of part.ingredients) this.WriteIngredient(ingredient, part.factor);
      this.y += 4;
    }
    this.y += 2;
  }

  private WriteIngredient(ingredient: Ingredient, factor: number): void {
    this.Reserve(8);
    this.Style(10.5, GREEN, 'bold');
    this.page.text(new Quantity(ingredient.quantity, ingredient.units?.abbreviation ?? null).Scaled(factor).Label(), MARGIN, this.y);
    this.Style(10.5, INK, 'normal');
    this.page.text(this.Printable(ingredient.shopping_products.name), MARGIN + 26, this.y);
    this.y += 6.5;
  }

  private WriteSteps(): void {
    this.WriteHeading('Préparation');
    for (const part of this.Parts('steps')) {
      this.WritePartTitle(part);
      for (const { step, number } of new NumberedSteps(part.steps).All()) this.WriteStep(step, number);
      this.y += 3;
    }
  }

  private WriteStep(step: Step, number: number | null): void {
    this.Reserve(14);
    if (number === null) {
      this.Style(11.5, INK, 'bold');
      this.WriteLines(step.content, 6.5, 0);
      return;
    }
    this.Style(13, GREEN, 'bold');
    this.page.text(String(number), MARGIN, this.y);
    this.Style(10.5, INK, 'normal');
    this.WriteLines(step.content, 5.4, 10);
    this.y += 3;
  }

  private WritePartTitle(part: RecipePart): void {
    if (this.recipe.recipe_bases.length === 0) return;
    this.Reserve(20);
    this.Style(12, GREEN, 'bold');
    this.WriteLines([part.title, part.amount].filter(Boolean).join(', '), 7.5, 0);
  }

  private Parts(content: 'ingredients' | 'steps'): RecipePart[] {
    return new ComposedRecipe(this.recipe).Parts(this.serving.Factor()).filter((part) => part[content].length > 0);
  }

  private WriteFooters(): void {
    const pages: number = this.page.getNumberOfPages();
    for (let index = 1; index <= pages; index++) {
      this.page.setPage(index);
      this.Style(8.5, MUTED, 'normal');
      this.page.text(`Cooky · ${index} / ${pages}`, MARGIN, this.page.internal.pageSize.getHeight() - 10);
    }
  }

  private WriteHeading(text: string): void {
    this.Reserve(24);
    this.page.setDrawColor(...LINE);
    this.page.line(MARGIN, this.y - 7, MARGIN + this.Width(), this.y - 7);
    this.Style(14, INK, 'bold');
    this.page.text(text, MARGIN, this.y);
    this.y += 9;
  }

  private WriteLines(text: string, height: number, indent: number): void {
    for (const line of this.page.splitTextToSize(this.Printable(text), this.Width() - indent) as string[]) {
      this.Reserve(height);
      this.page.text(line, MARGIN + indent, this.y);
      this.y += height;
    }
  }

  private Reserve(height: number): void {
    if (this.y + height <= this.page.internal.pageSize.getHeight() - MARGIN) return;
    this.page.addPage();
    this.y = MARGIN;
  }

  private Style(size: number, colour: Colour, weight: 'normal' | 'bold'): void {
    this.page.setFont('helvetica', weight).setFontSize(size).setTextColor(...colour);
  }

  private Printable(text: string): string {
    return text.replace(/\p{Extended_Pictographic}|\u{FE0F}|\u{200D}/gu, '').replace(/’/g, "'").trim();
  }

  private Width(): number {
    return this.page.internal.pageSize.getWidth() - MARGIN * 2;
  }
}
