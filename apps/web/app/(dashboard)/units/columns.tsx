"use client"

import { useState } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, Edit, Trash, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from "next/link"
import { EditUnitDialog } from "@/components/units/edit-unit-dialog"

export type Unit = {
    id: string
    name: string
    type: string
    status: string
    rentAmount: number
    property: {
        name: string
    }
}

// Extract the actions cell into a separate component to safely use React hooks (useState) per row
const UnitActionsCell = ({ unit }: { unit: Unit }) => {
    const [isEditOpen, setIsEditOpen] = useState(false);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                        <Link href={`/units/${unit.id}`}>
                            <Eye className="mr-2 h-4 w-4" /> View Details
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setIsEditOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" /> Edit Unit
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-600">
                        <Trash className="mr-2 h-4 w-4" /> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Mount the edit dialog here, controlled by the local row state */}
            <EditUnitDialog 
                unit={unit} 
                open={isEditOpen} 
                onOpenChange={setIsEditOpen} 
            />
        </>
    );
};

export const columns: ColumnDef<Unit>[] = [
    {
        id: "propertyName",
        accessorFn: (row) => row.property?.name || "Unknown Property",
        header: "Property",
    },
    {
        accessorKey: "name",
        header: "Unit",
    },
    {
        accessorKey: "rentAmount",
        header: "Rent (KES)",
        cell: ({ row }) => {
            const amountInKes = row.getValue<number>("rentAmount");
            return `KES ${amountInKes.toLocaleString()}`;
        }
    },
    {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
            const status = row.getValue<string>("status");
            return (
                <Badge variant={status === 'VACANT' ? 'default' : 'secondary'}>
                    {status}
                </Badge>
            )
        }
    },
    {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => <UnitActionsCell unit={row.original} />,
    },
]