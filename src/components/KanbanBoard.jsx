import React from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

const KanbanBoard = ({ tasks, updateTaskStatus }) => {
  const columns = {
    'To Do': tasks.filter(task => task.status === 'To Do'),
    'In Progress': tasks.filter(task => task.status === 'In Progress'),
    'Done': tasks.filter(task => task.status === 'Done')
  };

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    updateTaskStatus(draggableId, destination.droppableId);
  };

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'High': return 'text-red-600 bg-red-50';
      case 'Medium': return 'text-amber-600 bg-amber-50';
      case 'Low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex flex-col md:flex-row gap-6 h-full min-h-[500px]">
        {Object.entries(columns).map(([columnId, columnTasks]) => (
          <div key={columnId} className="flex-1 min-w-[300px] flex flex-col bg-gray-50/50 rounded-xl border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-100/50 rounded-t-xl">
              <h3 className="font-semibold text-gray-700">{columnId}</h3>
              <span className="bg-white text-gray-600 text-xs font-medium px-2 py-1 rounded-full border border-gray-200">
                {columnTasks.length}
              </span>
            </div>

            <Droppable droppableId={columnId}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`flex-1 p-4 space-y-4 overflow-y-auto ${snapshot.isDraggingOver ? 'bg-indigo-50/30' : ''}`}
                >
                  {columnTasks.map((task, index) => (
                    <Draggable key={task._id} draggableId={task._id} index={index}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`bg-white p-4 rounded-xl shadow-sm border ${
                            snapshot.isDragging ? 'border-indigo-500 shadow-md transform scale-[1.02]' : 'border-gray-200 hover:border-gray-300'
                          } transition-all`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium text-gray-900 leading-tight">{task.title}</h4>
                          </div>
                          
                          {task.description && (
                            <p className="text-sm text-gray-500 mb-4 line-clamp-2">{task.description}</p>
                          )}
                          
                          <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center space-x-2">
                              <span className={`text-xs px-2 py-1 rounded-md font-medium flex items-center ${getPriorityColor(task.priority)}`}>
                                {task.priority === 'High' && <AlertCircle className="w-3 h-3 mr-1" />}
                                {task.priority}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              {task.deadline && (
                                <div className="flex items-center text-xs text-gray-500" title="Deadline">
                                  <Clock className="w-3 h-3 mr-1" />
                                  {format(new Date(task.deadline), 'MMM d')}
                                </div>
                              )}
                              {task.assignedTo && (
                                <div className="w-6 h-6 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center text-[10px] font-bold text-indigo-700" title={task.assignedTo.name}>
                                  {task.assignedTo.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
};

export default KanbanBoard;
