export default function EmptyProjectsState({ colSpan = 7, message = "No projects available." }) {
  return (
    <tr>
      <td colSpan={colSpan} className="empty-state">{message}</td>
    </tr>
  );
}
