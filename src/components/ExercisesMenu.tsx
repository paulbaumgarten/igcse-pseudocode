import { ExerciseIndex } from "../exercises/schema";

type Props = {
  index: ExerciseIndex | null;
  onSelect: (file: string) => void;
};

export const ExercisesMenu = ({ index, onSelect }: Props) => {
  return (
    <section className="pane exercises-menu">
      <h3>Exercises</h3>
      {!index ? (
        <p>Loading exercises...</p>
      ) : (
        <ul>
          {index.exercises.map((exercise) => (
            <li key={exercise.id}>
              <button onClick={() => onSelect(exercise.file)}>
                {exercise.title} ({exercise.difficulty})
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
