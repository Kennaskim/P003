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
import { EditPropertyDialog } from "@/components/properties/edit-property-dialog"

export type Property = {
    id: string
    name: string
    address: string
    type: string
    _count: {
        units: number
    }
}

const PropertyActionsCell = ({ property }: { property: Property }) => {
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
                        <Link href={`/properties/${property.id}`}>
                            <Eye className="mr-2 h-4 w-4" /> View Details
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setIsEditOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" /> Edit Property
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-600">
                        <Trash className="mr-2 h-4 w-4" /> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Mount the edit dialog here, controlled by the local row state */}
            <EditPropertyDialog 
                property={property} 
                open={isEditOpen} 
                onOpenChange={setIsEditOpen} 
            />
        </>
    );
};

export const columns: ColumnDef<Property>[] = [
    {
        accessorKey: "name",
        header: "Property Name",
    },
    {
        accessorKey: "address",
        header: "Address",
    },
    {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => {
            return <Badge variant="outline">{row.getValue("type")}</Badge>
        }
    },
    {
        accessorKey: "_count.units",
        header: "Total Units",
    },
    {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => <PropertyActionsCell property={row.original} />,
    },
]